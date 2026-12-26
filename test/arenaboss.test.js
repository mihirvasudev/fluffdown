// The big ones of a zombie night: who comes when, how long he stays, that everything he does shows itself before, and that everybody can beat him.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Arena, BOSS_WAVES, KINDS, KNOWS } from '../shared/arena.js';
import { FULL, GIANT, post } from '../shared/arenaboss.js';
import { blocked, clear } from '../shared/fair.js';

const dice = (s) => () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
/** A long night with a clock of its own, straight to the last wave. v: what the pages know, q: how many nights they had. */
function night({ says = [1, 'bot'], v = KNOWS, q = 3, seed = 7, wave = 12 } = {}) {
  let t = 1000; const log = [], due = [], a = new Arena({ game: 'zombies', day: new Date(2026, 5, 1), now: () => t, rand: dice(seed), send: (i, m) => { if (!i && m.k !== 's') log.push({ ...m, T: a.T || 0 }); } });
  for (const x of a.timers) clearTimeout(x); a.timers.clear(); a.after = (ms, fn) => { due.push([t + ms, fn]); }; a.started = true; says.forEach((n, i) => (n === 'bot' ? a.bot(i) : a.event(i, { k: 'm', v, n, ...(q === null ? {} : { q }) }))); a.live = true; a.evening(); a.fresh(); a.next = 0.4;
  const s = { a, log, had: (k) => log.filter((m) => m.k === k), tick(n = 1, each) { while (n-- > 0 && !a.over) { t += 100; for (let i = 0; i < due.length; i++) if (due[i][0] <= t) { const f = due.splice(i--, 1)[0][1]; if (!a.over) f(); } a.step(0.1); each?.(); } return s; } };
  s.tick(5); a.mon.clear(); a.left = 0; a.wave = wave - 1; a.next = a.T; s.tick(25); return s;
}
/** Turns to whoever is nearest and shoots. hits: how often that works, part: 3 = always the glowing spot. */
function plays(s, i, hits = 0.6, part = 0, every = 4) {
  const { a } = s, p = a.p[i], r = dice(90 + i); let n = 0; return () => { if (p.state || ++n % every) return; const far = (m) => Math.hypot(p.x - m.x, p.z - m.z), l = [...a.mon.values()].filter((m) => clear(p.x, p.z, m.x, m.z, a.open)).sort((x, y) => far(x) - far(y))[0]; if (!l) return; const y = Math.atan2(-(l.x - p.x), -(l.z - p.z)); a.event(i, { k: 'm', x: p.x, z: p.z, y }); if (!p.guns[p.cur].mag) return a.event(i, { k: 'r' }); a.event(i, { k: 'f', a: y, x: l.x, z: l.z, h: r() < hits ? [[l.id, part]] : [] }); };
}
const him = (s) => [...s.a.mon.values()].find((m) => m.kind === GIANT);

const boss = (s) => [...s.a.mon.values()].find((m) => KINDS[m.kind].boss);
/** The full run, straight to a boss wave with the boss one wants. */
function run({ kind, wave = 8, seed = 7, says = [1, 'bot'], v = KNOWS }) { const s = night({ q: null, says, seed, v, wave: 2 }), { a } = s; a.mon.clear(); a.left = 0; a.goo.length = 0; if (kind) a.bosses[BOSS_WAVES.indexOf(wave)] = kind; a.wave = wave - 1; a.next = a.T; for (const p of a.p) { p.guns[0].g = 3; p.guns[0].up = wave > 8; p.safe = 0; } s.tick(25); s.m = boss(s); return s; }

test('who comes, and only if both pages know him', () => {
  assert.equal(run({ wave: 15 }).m.kind, GIANT); assert.equal(run({ wave: 15, v: 2 }).m.kind === GIANT, false, 'an old page gets one it knows'); for (const w of [4, 8, 12]) assert.notEqual(run({ wave: w }).m.kind, GIANT);
});
test('three acts each: whatever hurts shows itself first, and all of them can be beaten', () => {
  for (const [kind, wave] of [[4, 4], [6, 8], [7, 12], [8, 8], [GIANT, 15]]) for (let seed = 0; seed < 3; seed++) {
    const s = run({ kind, wave, seed }), { a, m } = s, name = `${kind} seed ${seed}`, f = plays(s, 0, 0.8, 0, 3), acts = []; let last = 0; s.tick(4000, () => { for (const p of a.p) { p.hp = p.max; p.state = 0; } if (!a.mon.has(m.id)) return; last = a.T; f(); if (acts.at(-1) !== m.n) acts.push(m.n); if (kind !== GIANT) assert.ok(!blocked(m.x, m.z, 0.2, a.open), `${name} is in a wall`); });
    assert.ok(!a.mon.has(m.id), `${name}: ${Math.round(m.hp / m.max * 100)} % left`); assert.deepEqual(acts.filter(Boolean), [1, 2, 3], name); assert.ok(last - m.t0 > 21, name); for (const x of s.had('trick')) for (let i = 2; i < x.l.length; i += 3) assert.ok(x.l[i] >= 1200, name); for (const x of s.had('hand')) if (x.r) assert.ok(x.ms >= 1200, name);
  }
});
test('good play is felt: an opening is worth three times as much, and time gives and takes nothing', () => {
  const take = (set, later = 0) => { const s = run({ kind: 4, wave: 8 }), { a, m } = s, p = a.p[0]; a.T += 20 + later; m.hp = m.max * 0.9; set?.(m, a); const h = m.hp; a.hit(m, 60, p, 0); return h - m.hp; }, body = take(), down = take((m, a) => { m.flat = a.T + 1; }); assert.ok(Math.abs(down / body - FULL.open / FULL.guard) < 0.01); assert.equal(take(null, 90).toFixed(3), body.toFixed(3));
  const bites = BOSS_WAVES.map((wave) => { const s = run({ kind: 4, wave }), { a } = s, p = a.p[0]; a.goo = [{ x: p.x, z: p.z, r: 2, at: a.T, dmg: 0 }]; const m = s.m; m.n = 2; m.next = 0; m.hold = 0; m.x = p.x + 6; m.z = p.z; for (let i = 0; i < 80 && !a.goo.some((g) => g.by === m.id); i++) { p.hp = 1e5; s.tick(); } const g = a.goo.find((q) => q.by === m.id); assert.ok(g, `wave ${wave}`); p.x = g.x; p.z = g.z; p.safe = 0; p.hp = 1000; p.state = 0; a.wound(p, g.dmg, g); return 1000 - p.hp; }); for (let i = 1; i < 4; i++) assert.ok(bites[i] > bites[i - 1], bites.join()); assert.ok(bites[0] > 10 && bites[3] <= 70, bites.join());
});
test('he runs into something hard, and lies there', () => {
  let crash = 0, open = 0; for (let seed = 0; seed < 6; seed++) { const s = run({ kind: 4, wave: 8, seed }), { a, m } = s, p = a.p[0]; a.p[1].state = 2; for (const o of [...a.mon.values()]) if (o !== m) a.mon.delete(o.id); m.n = 2; m.hp = m.max * 0.6; m.x = 7; m.z = 9; m.next = 0; p.x = 13; p.z = 7.5 + seed * 0.4; p.safe = Infinity; m.hold = 0; s.tick(60, () => { a.left = 0; }); const k = s.had('knock').find((q) => q.how === 'crash'); if (k) { crash++; assert.ok(m.hp < m.max * 0.6); } else open++; } assert.ok(crash > 0, `${crash} ${open}`);
});
test('a punch in the last moment, towards him, sends it back; too early or the wrong way does not', () => {
  for (const [when, off, ok] of [[0.3, 0, true], [0.9, 0, false], [0.3, Math.PI, false]]) for (const thrown of [true, false]) { const s = run({ kind: 6, wave: 8 }), { a, m } = s, p = a.p[0]; for (const o of [...a.mon.values()]) if (o !== m) a.mon.delete(o.id); a.left = 0; m.cool = 9; m.x = p.x; m.z = p.z - 5; a.taught = true; a.goo = [thrown ? { x: p.x, z: p.z, r: 2.3, dmg: 10, at: a.T + when } : { x: p.x, z: p.z, r: 2, dmg: 10, at: a.T + when, slam: true, by: m.id, back: 1 }]; a.event(0, { k: 'p', m: 'jab', s: 1, a: off }); assert.equal(s.had('back').length, ok ? 1 : 0, `${when} ${off} ${thrown}`); assert.equal(a.goo.length, ok ? 0 : 1); if (ok) { s.tick(6); assert.equal(s.had('knock').at(-1).how, 'back'); assert.ok(m.flat > a.T); } }
});
test('the rides count for the big ones too: once each time, and it pays', () => {
  const s = run({ kind: 4, wave: 8 }), { a, m } = s; m.x = 4; m.z = 6; m.cool = 9; const h = m.hp; a.ride(a.p[0], 0); s.tick(90, () => { m.x = 4; m.z = 6; }); assert.equal(s.had('knock').filter((k) => k.how === 'ride').length, 1); assert.ok(m.hp < h - m.max * 0.04);
  const q = run({ kind: 4, wave: 8 }); q.m.x = 6; q.m.z = -11.6; q.a.open = [true, true]; q.a.ride(q.a.p[0], 2); q.tick(60, () => { q.m.x = 6; q.m.z = -11.6; }); assert.equal(q.had('knock').length, 1);
});
test('three places: only a person can find the right one, the wrong one costs', () => {
  let seen = 0; for (let seed = 0; seed < 5; seed++) { const s = run({ kind: 7, wave: 8, seed }), { a, m } = s, p = a.p[0]; for (const o of [...a.mon.values()]) if (o !== m) a.mon.delete(o.id); a.left = 0; m.n = 3; m.hp = m.max * 0.3; m.odd = true; p.x = -11; p.z = 7; m.x = -11; m.z = 1; m.next = 0; m.hold = 0; p.safe = Infinity; const box = () => [...a.mon.values()].filter((o) => o.of === m.id); for (let i = 0; i < 40 && !box().length; i++) s.tick(); if (box().length !== 2) continue; seen++; const h = m.hp; a.hit(box()[0], 50, a.p[1], 0); assert.equal(box().length, 2); a.hit(m, 50, p, 0); assert.equal(m.hp, h, 'not while they move'); s.tick(26); a.hit(box()[0], 1e4, p, 0); assert.equal(box().length, 1); assert.equal(s.had('trick').at(-1).do, 'wrong'); a.hit(m, 50, p, 0); s.tick(2); assert.equal(s.had('knock').at(-1).how, 'found'); assert.equal(box().length, 0); }
  assert.ok(seen > 1, `${seen}`);
});
test('he is always where one can reach him, and he hurts nobody who steps aside', () => {
  for (const [x, z] of [[0, 4.6], [-17, 17], [18, 18], [0, 16], [-19, 3], [6, 2], [3, 19.5]]) { const s = run({ wave: 15 }), { a } = s, p = a.p[0]; p.x = x; p.z = z; p.safe = 0; let far = 0, n = 0; const hp = () => p.hp; s.tick(300, () => { const m = him(s), h = s.had('hand').at(-1); p.x = x; p.z = z; p.state = 0; p.hp = p.max; if (m && m.at === p && ['open', 'rest'].includes(m.do) && a.T - m.doT > 2.6) { n++; if (Math.hypot(m.x - x, m.z - z) > 9 || blocked(m.x, m.z, 0.3, a.open) || !clear(x, z, m.x, m.z, a.open)) far++; } void h; }); assert.ok(n > 5, `${x} ${z}: ${n}`); assert.ok(far < n * 0.1, `${x} ${z}: ${far} of ${n}`); void hp; }
  for (const f of [0, 1, 2, 3, -2, -1]) { const [hx, hz, d] = post({ x: 4, z: 9 }, f); assert.ok(Math.max(Math.abs(hx), Math.abs(hz)) > 21 + 4 && d >= 20); }
});
test('a short evening is as it was: he stays as long as he should', () => {
  for (const kind of [4, 6, 7]) { const s = night({ seed: 2, q: null, says: [0, 'bot'], wave: 2 }), { a } = s; if (!a.short) continue; a.mon.clear(); a.left = 0; a.bosses[0] = kind; a.wave = 3; a.next = a.T; s.tick(25); const m = boss(s), f = plays(s, 0, 0.8, 3); let last = 0; s.tick(1500, () => { for (const p of a.p) if (p.hp < 50) p.hp = p.max; f(); if (a.mon.has(m.id)) last = a.T; }); assert.ok(s.log.at(-1).saved); assert.ok(last - m.t0 > 18, `${last - m.t0}`); }
});
test('the last part: nothing can happen to anybody', () => { const s = run({ kind: GIANT, wave: 15, seed: 3 }), f = plays(s, 0, 0.8, 3); s.tick(3000, () => { for (const p of s.a.p) if (p.hp < 50) p.hp = p.max; f(); const m = him(s); if (m?.bye) { assert.equal(s.a.mon.size, 1); assert.equal(s.a.goo.length, 0); for (const p of s.a.p) assert.equal(p.state, 0); } }); assert.equal(s.had('hand').filter((x) => x.do === 'bye').length, 1); assert.equal(s.had('saved').length, 1); });
test('a way with a bend: all of it is shown before he starts', () => {
  let bent = 0, n = 0; for (let seed = 0; seed < 8; seed++) { const s = run({ kind: 8, wave: 8, seed }), { a, m } = s, p = a.p[0]; for (const o of [...a.mon.values()]) if (o !== m) a.mon.delete(o.id); a.left = 0; p.safe = Infinity; p.x = 8 + seed; p.z = 9; m.x = 7; m.z = 15; m.next = 0; s.tick(70, () => { assert.ok(!blocked(m.x, m.z, 0.3, a.open)); }); const t = s.had('trick').find((q) => q.do === 'skid'); if (!t) continue; n++; for (let i = 2; i < t.l.length; i += 3) assert.ok(t.l[i] >= 1200 && t.l[i] < 5000); for (let i = 5; i < t.l.length; i += 3) assert.ok(t.l[i] >= t.l[i - 3]); const [x, z] = t.l.slice(0, 2), e = t.l.slice(-3); if (Math.abs(Math.atan2((e[0] - 7) * (z - 15) - (e[1] - 15) * (x - 7), (e[0] - 7) * (x - 7) + (e[1] - 15) * (z - 15))) > 0.3) bent++; assert.ok(s.had('knock').length || m.flat); } assert.ok(n > 4 && bent > 2, `${n} ${bent}`);
});
test('a ride in the middle of it does no harm to the evening', () => { const s = run({ kind: 8, wave: 8 }), { a, m } = s; a.p[0].safe = Infinity; for (let i = 0; i < 2; i++) { m.hp = m.max * (i ? 0.3 : 0.6); m.actT = -99; s.tick(110); } assert.equal(m.n, 3); m.x = 4; m.z = 6; a.ride(a.p[0], 0); s.tick(80, () => { m.hp = Math.max(m.hp, m.max * 0.2); }); assert.equal(s.had('knock').length, 1); assert.ok(a.mon.has(m.id)); });
test('nobody big stands on your toes', () => { for (const kind of [4, 6, 7]) { const s = run({ kind, wave: 4 }), { a, m } = s, p = a.p[0]; let near = 0, n = 0; s.tick(300, () => { p.hp = p.max; p.state = 0; if (m.way || m.dash || m.flat > a.T || !a.mon.has(m.id)) return; n++; if (Math.hypot(m.x - p.x, m.z - p.z) < 3.6) near++; }); assert.ok(near < n * 0.12, `${kind}: ${near} of ${n}`); } });
test('he waits until every page can draw him, and if one never can, another one comes', () => {
  const go = (each) => { const s = night({ q: null, wave: 2 }), { a } = s; a.mon.clear(); a.left = 0; a.goo.length = 0; a.bosses[3] = GIANT; a.event(0, { k: 'art', v: 0 }); a.p[0].safe = Infinity; a.wave = 14; a.next = a.T; s.tick(60); assert.ok(!boss(s) && a.wave === 15 && !a.next); each(s); return s; };
  const s = go((x) => { x.a.event(0, { k: 'art', v: 1 }); x.tick(10); }), m = boss(s); assert.equal(m.kind, GIANT); s.tick(60); const hp = m.hp; s.a.event(0, { k: 'art', v: 0 }); s.a.hit(m, 50, s.a.p[0], 0); assert.equal(m.hp, hp, 'hit without being seen'); s.a.event(0, { k: 'art', v: 1 }); s.a.hit(m, 50, s.a.p[0], 0); assert.ok(m.hp < hp);
  const o = go((x) => x.tick(420)); assert.ok(boss(o) && boss(o).kind !== GIANT); assert.ok(!o.had('hand').length);
});
