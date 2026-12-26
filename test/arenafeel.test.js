// How the long night feels (shared/arenafeel.js, src/arenafeel.js): the first shop, new ideas, a risk that pays, and presses that come a blink too early.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as mod from 'node:module';
import { Arena, EVENING, KNOWS } from '../shared/arena.js';
import { LEAD, LESSON, RISK } from '../shared/arenafeel.js';
import { BODY, SPOTS, slide } from '../shared/fair.js';

const dice = (s) => () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
/** says: what the first step of each page says; one page plays with the robot. */
function match(says = [{ n: EVENING.first, w: 1 }], seed = 3) {
  let t = 1000; const log = [], due = [], a = new Arena({ game: 'zombies', day: new Date(2026, 5, 1), now: () => t, rand: dice(seed), send: (i, m) => { if (!i && m.k !== 's') log.push({ ...m, T: a?.T || 0 }); } });
  for (const x of a.timers || []) clearTimeout(x); a.timers?.clear?.(); a.after = (ms, f) => due.push([t + ms, f]); a.started = true; says.forEach((e, i) => a.event(i, { k: 'm', v: KNOWS, ...e })); if (says.length < 2) a.bot(1); a.live = true; a.evening(); a.fresh(); a.next = 0.4;
  const run = (secs, each) => { for (let k = 0; k < secs * 10 && !a.over; k++) { t += 100; for (let i = 0; i < due.length; i++) if (due[i][0] <= t) { const f = due.splice(i--, 1)[0][1]; if (!a.over) f(); } a.step(0.1); if (each?.() === false) return true; } return false; };
  const clear = () => { for (const m of [...a.mon.values()]) { a.mon.delete(m.id); } a.left = 0; };
  /** Straight to the beginning of wave w. */
  const to = (w) => { clear(); a.wave = w - 1; a.next = a.T + 0.1; run(0.3); };
  return { a, log, run, clear, to, last: (k) => log.filter((m) => m.k === k).at(-1), pass: (ms) => { t += ms; } };
}

const brk = (a, clear, run) => { run(3); clear(); const s = a.spawn; a.spawn = (...x) => { const m = s.apply(a, x); a.mon.delete(m.id); return m; }; run(0.3); }; // the first pack was announced already: nobody else climbs out
test('in the first break the friend walks to a blaster you can pay, waits for you on the way, and goes on with his life once you have it', () => {
  const { a, log, run, clear, to } = match(), [o, p] = a.p; to(1); o.cash = 1000; brk(a, clear, run); const m = log.filter((q) => q.k === 'lead').at(-1); assert.ok(m, 'he says where he is going'); const s = SPOTS[m.i]; assert.equal(s.k, 'gun'); assert.ok(s.cost <= 1000);
  Object.assign(o, { x: 0, z: 14 }); run(5); const gap = Math.hypot(o.x - p.x, o.z - p.z); assert.ok(gap < LEAD.ahead + 1, `he does not run away: ${gap}`);
  const way = []; for (let i = 0; i < 90 && Math.hypot(p.x - s.x, p.z - s.z) > 3; i++) { way.push([p.x, p.z]); if (way.length > 8) [o.x, o.z] = way[way.length - 9]; run(0.1); } const d = Math.hypot(p.x - s.x, p.z - s.z); assert.ok(d < 3 && d > 1.2, `next to the counter, not in front of it: ${d}`);
  Object.assign(o, { x: s.x, z: s.z }); a.event(0, { k: 'u', i: m.i }); assert.ok(o.bought); run(0.3); assert.equal(log.filter((q) => q.k === 'lead').at(-1).i, -1); assert.ok(!a.guide);
});
test('he gets there while you walk close behind him or stand in his way', () => {
  for (let seed = 1; seed < 7; seed++) { const { a, run, clear, to } = match(undefined, seed), [o, p] = a.p; to(1); o.cash = 1000; brk(a, clear, run); const L = a.guide; run(13, () => { const d = Math.hypot(p.x - o.x, p.z - o.z); if (d > 3) slide(o, (p.x - o.x) / d * 0.45, (p.z - o.z) / d * 0.45, BODY, a.open); }); const d = Math.hypot(p.x - L.to[0], p.z - L.to[1]); assert.ok(d < 0.8, `${seed}: ${d}`); }
});
test('who cannot pay for anything, or has bought something already, is not led anywhere', () => {
  for (const f of [(o) => { o.cash = 50; }, (o) => { o.cash = 5000; o.bought = true; }]) { const { a, log, run, clear, to } = match(); to(1); run(3); clear(); f(a.p[0]); a.pay = () => 0; run(3); assert.ok(!log.some((q) => q.k === 'lead')); }
});
test('whoever is the first with a new idea is alone with it, and it hurts less', () => {
  let seen = 0; for (let seed = 1; seed < 9; seed++) { const { a, to, run } = match(undefined, seed); a.p[0].safe = 1e9; for (const w of [2, 3, 4, 5]) { to(w); run(14, () => { for (const n of ['leap', 'sneak', 'ring', 'guard']) { const s = a.school?.[n]; if (!s || a.wave !== s.w || !a.mon.has(s.id) || a.T >= s.t + LESSON.secs) continue; seen++; let k = 0; for (const m of a.mon.values()) if (m.will === n) k++; assert.ok(k <= 1, `${n} ${k}`); } }); } }
  assert.ok(seen > 50); const hurt = (easy) => { const { a, to } = match(); to(3); const p = a.p[0]; p.safe = 0; p.hp = 100; a.wound(p, 20, { x: 0, z: 0, kind: 1, easy }); return 100 - p.hp; }; assert.ok(Math.abs(hurt(true) - hurt(false) * LESSON.hurts) < 0.01);
});
test('with little life left a splat from close by gives some back, from far away or with plenty it does not', () => {
  const heal = (hp, d) => { const { a, to, log } = match(); to(5); const p = a.p[0]; p.hp = hp; for (const m of [...a.mon.values()]) a.mon.delete(m.id); a.spawn(0, [p.x, p.z - d], undefined, { wait: 0 }); const m = [...a.mon.values()].at(-1); a.hit(m, 1e6, p, false); assert.equal(log.filter((q) => q.k === 'die').at(-1).heal || 0, Math.round(p.hp - hp)); return p.hp - hp; };
  assert.equal(heal(20, 2), RISK.heal); assert.equal(heal(20, 8), 0); assert.equal(heal(80, 2), 0);
});
test('down: the page hears who it was and where he stood', () => {
  const { a, to, last } = match(); to(5); const p = a.p[0]; for (let k = 0; k < 2; k++) { p.safe = 0; p.potion = -1; a.wound(p, 1e4, { x: 3, z: 4, kind: 2, id: 77 }); } assert.deepEqual(last('down').by, { kind: 2, id: 77, x: 3, z: 4 });
});

const can = !!mod.registerHooks; let feel; if (can) { mod.registerHooks({ load: (url, ctx, next) => (/\.css$/.test(url) ? { format: 'module', source: '', shortCircuit: true } : next(url, ctx)) }); feel = await import('../src/arenafeel.js'); }
const t_ = (name, f) => test(name, { skip: !can && 'needs a newer node' }, f);
/** Hands that write down what really happened. */
const hands = (o) => { const did = [], g = { T: 10, rest: 0, reT: 0, reN: 1, cd: 0, over: false, tried: false, me: { state: 0, guns: [[0, 0], [1, 0]] }, fist: (m) => did.push(`fist ${m}`), swap: () => did.push('swap'), magic: (i) => did.push(`magic ${i}`), slap: (k) => { did.push('slap'); return !k; }, ...o }; feel.listen(g); return { g, did, go: (s) => { g.T += s; g.reT = Math.max(0, g.reT - s); feel.due(g); } }; };
t_('a press that comes a blink too early counts as soon as it can, one that comes much too early does not', () => {
  const a = hands({ rest: 10.15 }); a.g.fist('jab', 1); assert.ok(!a.did.includes('fist jab')); a.go(0.05); assert.ok(!a.did.includes('fist jab')); a.go(0.11); assert.equal(a.did.filter((x) => x === 'fist jab').length, 1); a.go(0.2); assert.equal(a.did.filter((x) => x === 'fist jab').length, 1, 'once');
  const b = hands({ reT: 0.2 }); b.g.swap(); assert.deepEqual(b.did, []); b.go(0.21); assert.deepEqual(b.did, ['swap']);
  const c = hands({ reT: 0.65 }); c.g.slap(); assert.deepEqual(c.did, []); c.go(0.06); assert.deepEqual(c.did, ['slap'], 'the green moment has just begun'); const d = hands({ reT: 0.95 }); d.g.slap(); assert.deepEqual(d.did, ['slap'], 'far too early is a miss, as always');
});
t_('whoever goes down in between does nothing any more', () => { const a = hands({ rest: 10.1 }); a.g.fist('jab', 1); a.g.me.state = 1; a.go(0.12); assert.ok(!a.did.includes('fist jab')); });
t_('the bar of a boss shows for a moment what the last hits took, and then follows', () => {
  const b = { id: 0, v: 100, hp: 100, t: 0, t0: 0 }; feel.drain(b, 7, 100, 0, 0.02); assert.equal(feel.drain(b, 7, 70, 1, 0.02), 100); assert.equal(feel.drain(b, 7, 70, 1.3, 0.02), 100); let v; for (let T = 1.5; T < 2.4; T += 0.02) v = feel.drain(b, 7, 70, T, 0.02); assert.equal(v, 70); assert.equal(feel.drain(b, 8, 100, 3, 0.02), 100, 'somebody new begins full');
  let hp = 100, T = 4; for (let i = 0; i < 200; i++) { T += 0.02; hp -= 0.2; v = feel.drain(b, 8, hp, T, 0.02); } assert.ok(v - hp < 40, `it does not wait for ever under steady fire: ${v} ${hp}`);
});
