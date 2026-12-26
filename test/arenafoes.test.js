// Everyday monsters: what they do to each other, and the four who joined them (shared/arenafoes.js).
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { Arena, CATCHER, GIFT, KINDS, KNOWS, POTION, POTIONS, PUSHER, SNEEZER, THIEF } from '../shared/arena.js'; import { HUNT, LADDER, LOOT, SHOE, SNEEZE, STRIKE, WHEN, hooks } from '../shared/arenafoes.js'; import { clear } from '../shared/fair.js';

const dice = (s) => () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), yawTo = (p, m) => Math.atan2(-(m.x - p.x), -(m.z - p.z));
/** A night on a clock of its own. quiet: nobody comes by himself, and the friend stands behind you. */
function night({ says = [0, 'bot'], seed = 7, v = KNOWS, quiet = true, wave = 2 } = {}) {
  let t = 1000; const log = [], due = [], a = new Arena({ game: 'zombies', day: new Date(2026, 5, 1), now: () => t, rand: dice(seed), send: (i, m) => { if (!i && m.k !== 's') log.push(m); } });
  for (const q of a.timers) clearTimeout(q); a.timers.clear(); a.after = (ms, fn) => { due.push([t + ms, fn]); }; a.started = true; says.forEach((n, i) => { if (n === 'bot') return a.bot(i); a.event(i, { k: 'm', v, n }); }); a.live = true; a.evening(); a.fresh(); a.next = 0.4;
  const p = a.p[0], s = { a, log, p, had: (w) => log.filter((m) => m.k === 'foe' && (!w || m.w === w)), tick(n = 1, each) { while (n-- > 0 && !a.over) { t += 100; for (let i = 0; i < due.length; i++) if (due[i][0] <= t) { const f = due.splice(i--, 1)[0][1]; if (!a.over) f(); } a.step(0.1); each?.(); } return s; } };
  if (quiet) { a.next = 0; a.wave = wave; a.waveT = 0; a.waves = () => {}; a.think = () => {}; a.odd = 1e9; a.left = 5; a.T = 5; hooks.begin(a, wave); Object.assign(a.foes, { n: 0, two: false, shoe: 1e9 }); p.safe = 1e9; find: for (const [x, z] of [[p.x, p.z], [0, 9], [0, 3], [-6, 6], [6, 6], [0, 14]]) for (let y = 0; y < 6.3; y += 0.1) { const ok = [-1, 1].every((k) => clear(x, z, x - Math.sin(y) * 10 + Math.cos(y) * k * 2.5, z - Math.cos(y) * 10 - Math.sin(y) * k * 2.5, a.open, 0.5)) && clear(x, z, x - Math.sin(y) * 10, z - Math.cos(y) * 10, a.open, 0.8); if (ok) { Object.assign(p, { x, z, yaw: y }); s.free = true; break find; } } assert.ok(s.free, 'room for a scene'); a.p[1].safe = 1e9; s.at = (d, side = 0) => [p.x - Math.sin(p.yaw) * d + Math.cos(p.yaw) * side, p.z - Math.cos(p.yaw) * d - Math.sin(p.yaw) * side]; Object.assign(a.p[1], { x: s.at(-1)[0], z: s.at(-1)[1] }); s.put = (kind, d, side, o) => a.spawn(kind, s.at(d, side), undefined, { wait: 0, ...o }); }
  return s;
}
const shoot = (s, m, dmg = 1) => { s.a.how = 0; s.a.hit(m, dmg, s.p, 0); };

test('every place this part answers at exists, on the referee and on the page', () => {
  const read = (f) => fs.readFileSync(new URL(`../${f}`, import.meta.url), 'utf8'); for (const dir of ['shared', 'src']) { const src = read(`${dir}/arena.js`), names = new Set([...src.matchAll(/(?:first|all|gather)\('(\w+)'/g)].map((m) => m[1])), own = read(`${dir}/arenafoes.js`).split('export const hooks = {')[1].split('\n};')[0]; const l = [...own.matchAll(/^ {2}(\w+)\(/gm)].map((m) => m[1]); assert.ok(l.length > 3); for (const n of l) assert.ok(names.has(n) || (dir === 'src' && /^(on|did)_\w+$/.test(n)), `${dir}: ${n}`); }
});

test('he hides behind somebody and pushes him, and is embarrassed when nobody is in front of him any more', () => {
  const s = night(), q = s.put(0, 8, 0), m = s.put(PUSHER, 9, 0.5); s.tick(15); assert.equal(s.had('push')[0]?.on, q.id); assert.ok(far(m, s.p) > far(q, s.p), 'behind him'); const d = far(q, s.p), alone = night(), r = alone.put(0, 8, 0); alone.tick(15); s.tick(8); alone.tick(8); assert.ok(far(q, s.p) < d); assert.ok(far(q, s.p) < far(r, alone.p), 'faster than by himself');
  s.a.hit(q, 1e6, s.p, 0); s.tick(2); assert.equal(s.had('oops').length, 1); const at = [m.x, m.z]; s.tick(10); assert.deepEqual([m.x, m.z], at, 'he stands there');
});

test('he catches whatever comes at his chest and throws it back where you stood; then his hands are empty, and a fist takes it from him', () => {
  const s = night(), m = s.put(CATCHER, 6, 0), T0 = 6; s.tick(T0); for (let i = 0; i < 3; i++) { shoot(s, m, 1e4); s.tick(1); } assert.equal(m.hp, m.max); assert.equal(s.had('caught').length, 3); s.tick(12); const [t] = s.had('throw'); assert.ok(t && t.n === 3); assert.ok(Math.hypot(t.x - s.p.x, t.z - s.p.z) < 0.1); assert.ok(t.ms >= 900, 'time to step aside'); shoot(s, m, 1); assert.ok(m.hp < m.max, 'empty hands'); assert.ok(far(m, s.p) > 3.5, 'he keeps away');
  const h = night(), n = h.put(CATCHER, 6, 0); h.tick(T0); h.a.how = 0; h.a.hit(n, 1, h.p, 1); assert.ok(n.hp < n.max, 'not his head'); shoot(h, n); const g = h.p.guns[0]; g.mag = 1; h.a.how = 1; h.a.hit(n, 1, h.p, 0); assert.equal(g.gold, h.a.gun(h.p).mag); assert.equal(n.n, 0); shoot(h, n); assert.equal(h.had('caught').length, 1);
  const w = night(), q = w.put(CATCHER, 6, 0); w.tick(70); assert.ok(w.had('open').length >= 1, 'nobody shoots: he shows his empty hands'); assert.ok(w.a.mon.has(q.id));
});

test('a sneeze blows over whoever stands in front of him, even you; a hit on the nose turns him round', () => {
  const s = night(), f = s.put(0, 5, 0, { wait: 9 }), m = s.put(SNEEZER, 7, 0), me = [s.p.x, s.p.z, s.p.hp]; s.tick(8); assert.equal(s.had('ah').length, 1); s.tick(SNEEZE.ah * 10); assert.equal(s.had('choo').length, 1); assert.ok(f.flat > s.a.T); assert.ok(m.flat > s.a.T, 'and himself'); assert.ok(far(f, s.p) > SNEEZE.stop - 0.3); assert.deepEqual([s.p.x, s.p.z, s.p.hp], me, 'you are safe here'); const o = night(), k = o.put(SNEEZER, 6, 0); o.p.safe = 0; o.tick(8); shoot(o, k); o.tick(SNEEZE.ah * 10); assert.equal(o.had('turn').length, 0, 'only his nose turns him'); assert.ok(o.log.some((q) => q.k === 'ouch' && q.who === 0));
  const b = night(), back = b.put(0, 8.5, 0, { wait: 9 }), front = b.put(0, 4.5, 0, { wait: 9 }), n = b.put(SNEEZER, 6.5, 0); b.tick(8); b.a.how = 0; b.a.hit(n, 1, b.p, 1); b.tick(6); assert.equal(b.had('turn').length, 1); assert.ok(back.air > b.a.T || back.flat > b.a.T, 'his own people'); assert.ok(!(front.flat > b.a.T) && !(front.air > b.a.T));
});

test('the thief takes only what lies about for a while, gives it back when he pops, and is gone after some seconds by himself', () => {
  const s = night(), m = s.put(THIEF, 7, 0, { more: { loot: 2 } }); Object.assign(m, { loot: 2, side: 1, end: s.a.T + LOOT.stay }); const hp = s.p.hp; s.tick(20); s.a.drops.clear(); shoot(s, m, 1e6); assert.equal([...s.a.drops.values()].at(-1).type, 2); assert.equal(s.p.hp, hp);
  const l = night(), n = l.put(THIEF, 7, 0); Object.assign(n, { loot: 1, side: 1, end: l.a.T + LOOT.stay }); l.tick(LOOT.stay * 10 + 3); assert.ok(!l.a.mon.has(n.id)); assert.equal(l.had('left').length, 1); assert.ok(!l.log.some((q) => q.k === 'die'));
  const d = night(), c = d.at(6, 1); d.a.drop(c[0], c[1], 1); const id = [...d.a.drops.keys()][0], o = d.put(THIEF, 8, 0); Object.assign(o, { want: id, side: 1, end: d.a.T + LOOT.stay }); d.tick(20); assert.equal(d.had('grab')[0]?.y, 1); assert.ok(!d.a.drops.has(id));
});

test('somebody ties his shoe and the others fall over him', () => {
  const s = night({ seed: 3 }), l = [s.put(0, 7, 0), s.put(1, 8.2, 0.1), s.put(5, 8.8, -0.2)]; s.a.foes.shoe = 0; let n = 0; s.tick(SHOE.tie * 10 + 10, () => { if (l.some((m) => m.flat > s.a.T)) n++; }); assert.equal(s.had('tie').length, 1); assert.equal(s.had('tie')[0].id, l[0].id); assert.ok(s.had('trip').length >= 1); assert.ok(n >= 8); assert.equal(s.had('huh').length, 1); assert.ok(l.every((m) => m.hp === m.max), 'nobody is hurt');
});

test('two with a ladder: hit one and he turns round with it, whoever is in the way falls; without one of them it lies on the ground', () => {
  const s = night({ wave: 3 }), a = s.a; a.foes.two = true; a.foes.at = 0; s.tick(1); const [e] = s.had('ladder'); assert.ok(e); const m = a.mon.get(e.id), o = a.mon.get(e.on); assert.ok(Math.abs(far(m, o) - LADDER.long) < 0.2); s.tick(20); assert.ok(Math.abs(far(m, o) - LADDER.long) < 0.7, `${far(m, o)}`); const u = [(s.p.x - m.x) / far(s.p, m), (s.p.z - m.z) / far(s.p, m)], x = a.spawn(1, [m.x + u[0] * 1.6, m.z + u[1] * 1.6], undefined, { wait: 9 }), y = a.spawn(1, [m.x - u[0] * 1.6, m.z - u[1] * 1.6], undefined, { wait: 9 });
  shoot(s, m); s.tick(LADDER.whirl * 10 + 1); assert.equal(s.had('whirl').length, 1); assert.ok(x.flat > a.T || y.flat > a.T); a.hit(o, 1e6, s.p, 0); s.tick(1); assert.equal(m.lad, null); assert.ok(!m.apart);
});

test('whole evenings: they come, no wave gets longer or stuck, and a page from before never hears of them', () => {
  for (const says of [[0, 'bot'], [1, 'bot'], [1, 1]]) { const kinds = new Set(); for (let seed = 1; seed < 6; seed++) { const s = night({ says, seed, quiet: false }), { a } = s; let gun = 0, still = 0, last = ''; s.tick(6000, () => { for (const p of a.p) { p.hp = p.max; if (p.state) p.state = 0; } if (++gun % 4 === 0) { const m = [...a.mon.values()].filter((q) => clear(a.p[0].x, a.p[0].z, q.x, q.z, a.open)).sort((x, y) => far(x, a.p[0]) - far(y, a.p[0]))[0]; if (m) { a.p[0].yaw = yawTo(a.p[0], m); a.how = 0; a.hit(m, m.max * 0.4, a.p[0], 0); } } const now = `${a.wave} ${a.left} ${a.mon.size}`; still = now === last ? still + 1 : 0; last = now; if (still > 300) { assert.ok([...a.mon.values()].some((m) => m.star) || [...a.mon.values()].every((m) => m.kind < PUSHER && !m.lad && !(m.tie > a.T)), `${says} ${seed}: wave ${now}`); for (const m of [...a.mon.values()]) a.hit(m, 1e6, a.p[0], 0); } /* a ghost keeps his distance, and this player stands still */ }); for (const q of s.log) if (q.k === 'new' && q.kind >= PUSHER && q.kind <= THIEF) kinds.add(q.kind); assert.ok(a.wave >= 4, `${a.wave}`); } assert.equal(kinds.size, 4, `${says}: ${[...kinds]}`); }
  for (let v = 0; v < 3; v++) { const s = night({ says: [1, 'bot'], v, quiet: false }); s.tick(1500, () => { s.p.hp = 100; for (const m of [...s.a.mon.values()]) if (s.a.T - m.t0 > 4) s.a.hit(m, 1e6, s.p, 0); }); assert.ok(s.a.wave > 2); assert.ok(!s.log.some((q) => q.k === 'foe' || (q.k === 'new' && q.kind >= PUSHER)), `version ${v}`); }
});

test('what they carry is something the page can draw', () => { const l = new Set(); for (let seed = 1; seed < 30; seed++) { const s = night({ seed }); s.a.foes.bag = [THIEF]; s.a.foes.n = 1; s.a.foes.at = 0; s.tick(1); const e = s.log.find((q) => q.k === 'new' && q.kind === THIEF); if (e) l.add(e.loot); } assert.ok(l.size > 2); for (const t of l) assert.ok((t >= 1 && t < 4) || (t >= POTION && t < POTION + POTIONS.length && t < GIFT), `${t}`); assert.ok(KINDS.length > THIEF); assert.ok(WHEN.most[0] < 3); });

/** Somebody with a will of his own, at once. */
const willing = (s, kind, d, side, will) => { const m = s.put(kind, d, side); m.will = will; m.own = true; return m; };

test('one comes from behind, and stands still for as long as you look at him, but not for ever', () => {
  const s = night({ wave: 4 }), m = willing(s, 0, 8, 0, 'sneak'); s.tick(20); const d = far(m, s.p); assert.ok(d > 7.9, `${d}`); assert.equal(s.had('froze').length, 1); s.p.yaw += Math.PI; s.tick(10); assert.ok(far(m, s.p) < d - 1, 'he comes'); s.p.yaw -= Math.PI; const e = far(m, s.p); s.tick(10); assert.ok(e - far(m, s.p) < 0.2); s.tick(45); assert.equal(m.will, '');
});

test('one waits at a distance: he runs when you load, not before', () => {
  let least = 9; const s = night({ wave: 5 }), m = willing(s, 0, 6, 0, 'ring'); m.bored = 1e9; s.tick(50, () => { if (clear(m.x, m.z, s.p.x, s.p.z, s.a.open, 0.4)) least = Math.min(least, far(m, s.p)); }); assert.ok(least > 4, `${least}`); Object.assign(m, { x: s.at(6)[0], z: s.at(6)[1] }); assert.equal(s.had('rush').length, 0); s.p.loaded = 1e9; s.tick(1); assert.deepEqual(s.had('rush').map((q) => q.v), [1]); s.p.loaded = 0; s.tick(12); assert.ok(far(m, s.p) < 3, `${far(m, s.p)}`);
});

test('one leaps where you stood: step aside and he is dizzy, stay and it hurts; a duck helps, too', () => {
  for (const way of ['stay', 'aside', 'duck']) { const s = night({ wave: 3 }), m = willing(s, 1, 6, 0, 'leap'); s.p.safe = 0; for (let i = 0; i < 40 && !s.had('leap').length; i++) s.tick(1); const [e] = s.had('leap'); assert.ok(e); assert.ok(e.ms + e.v >= 1100, 'time to see it'); if (way === 'aside') { const [x, z] = [Math.cos(s.p.yaw), -Math.sin(s.p.yaw)]; s.p.x += x * 1.6; s.p.z += z * 1.6; } s.tick(11); if (way === 'duck') s.p.duck = s.a.T + 1; s.tick(3); assert.equal(s.had('landed').length, 1); const hurt = s.log.some((q) => q.k === 'ouch' && q.who === 0); assert.equal(hurt, way === 'stay', way); if (way === 'aside') assert.ok(m.dizzy > s.a.T); }
});

test('the big one guards his chest: aim elsewhere, use a fist, shoot when he has struck, or let the other one do it from the side', () => {
  const s = night({ wave: 6 }), m = willing(s, 2, 6, 0, 'guard'), { a, p } = s; s.tick(6); const cost = (fn) => { const h = m.hp; fn(); return h - m.hp; }; assert.ok(cost(() => shoot(s, m, 10)) < 3); assert.equal(s.had('tock').length, 1); for (const part of [1, 2]) assert.equal(cost(() => { a.how = 0; a.hit(m, 10, p, part); }), 10); assert.equal(cost(() => { a.how = 3; a.hit(m, 10, p, 0); }), 10);
  const q = a.p[1]; Object.assign(q, { x: m.x + Math.cos(p.yaw) * 5, z: m.z - Math.sin(p.yaw) * 5 }); assert.equal(cost(() => { a.how = 0; a.hit(m, 10, q, 0); }), 10); a.how = 1; a.hit(m, 1, p, 0); assert.equal(cost(() => shoot(s, m, 10)), 10, 'after a fist');
});

test('ghosts keep away from you and go on throwing', () => { const s = night({ wave: 5 }), m = willing(s, 3, 5, 0, 'ghost'); let least = 99; s.tick(120, () => { least = Math.min(least, far(m, s.p)); }); assert.ok(least > 3); assert.ok(s.log.some((q) => q.k === 'goo')); });

test('from the third wave on they come from more than one side, never from right behind your back', () => {
  let out = 0, all = 0; for (let seed = 1; seed < 9; seed++) { const s = night({ seed, says: [1, 'bot'], quiet: false }), sp = s.a.spawn; s.a.spawn = function (...x) { const m = sp.apply(s.a, x); if (s.a.wave > 2 && m.kind < 6 && !m.mini && !s.p.state) { all++; const d = Math.abs(Math.atan2(Math.sin(yawTo(s.p, m) - s.p.yaw), Math.cos(yawTo(s.p, m) - s.p.yaw))); if (d > 0.9) { out++; assert.ok(far(m, s.p) > 4.5 || m.lad, `${far(m, s.p)}`); } } return m; }; s.tick(1200, () => { s.p.hp = 100; for (const m of [...s.a.mon.values()]) if (s.a.T - m.t0 > 3) s.a.hit(m, 1e6, s.p, 0); }); }
  assert.ok(all > 60); assert.ok(out / all > 0.25 && out / all < 0.75, `${out} of ${all}`);
});

/** The same scenes in the long night. */
const long = (o) => { const s = night(o); s.a.full = true; return s; };

test('in the long night nobody strikes whom you have not seen for half a second: he goes round you into your picture', () => {
  for (const kind of [0, 1, 2]) {
    const s = long({ wave: 9 }), m = s.put(kind, -2.6, 0.3); m.will = ''; s.p.safe = 0; s.p.max = s.p.hp = 1e6; let held = 0, seen = 0; for (let i = 0; i < 100 && !held; i++) { s.tick(1); if (Math.abs(Math.atan2(Math.sin(yawTo(s.p, m) - s.p.yaw), Math.cos(yawTo(s.p, m) - s.p.yaw))) < STRIKE.half) seen += 0.1; if (m.hold > 0) held = seen; }
    assert.ok(held >= STRIKE.seen - 0.11, `kind ${kind}: in the picture for ${held} s before he strikes`);
  }
});

test('and more may strike at once only slowly, leaps count, too', () => {
  for (const [wave, most] of [[2, 1], [4, 2], [7, 3], [9, 5], [14, 7]]) { const s = long({ wave }), l = Array.from({ length: 8 }, (_, i) => { const m = s.put(i % 2, 3 + (i % 3), (i - 4) * 0.4); m.will = i % 2 ? 'leap' : ''; m.look = [1, 1]; return m; }); let top = 0; s.tick(120, () => { top = Math.max(top, l.filter((m) => m.jump_ || ((m.hold > 0 || m.dash) && m.at === s.p)).length); }); assert.ok(top <= most, `wave ${wave}: ${top}`); assert.ok(top >= 1); }
});

test('later a leaper lands where you are going, not where you are; stop, and he misses', () => {
  const land = (wave) => { const s = long({ wave }), m = willing(s, 1, 6, 0, 'leap'); m.look = [1, 1]; m.leapT = s.a.T + 1; const dx = Math.cos(s.p.yaw) * 0.3, dz = -Math.sin(s.p.yaw) * 0.3; let at; for (let i = 0; i < 40 && !at; i++) { s.p.x += i % 14 < 7 ? dx : -dx; s.p.z += i % 14 < 7 ? dz : -dz; s.tick(1); const [e] = s.had('leap'); if (e) at = Math.hypot(e.x - s.p.x, e.z - s.p.z); } return at; };
  assert.ok(land(4) < 0.35); const d = land(HUNT.ahead + 1); assert.ok(d > 0.5 && d <= HUNT.lead + 0.35, `${d}`);
});
