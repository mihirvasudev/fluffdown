// The places where the parts of a zombie night join the referee and the page (shared/arenahooks.js, src/arenahooks.js).
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { askers } from '../shared/arenahooks.js'; import { Arena, EVENING, KINDS, KNOWS } from '../shared/arena.js'; import { clear } from '../shared/fair.js';
const read = (f) => fs.readFileSync(new URL(`../${f}`, import.meta.url), 'utf8'), PARTS = ['arenamini', 'arenaview', 'arenahit', 'arenalaw1', 'arenalaw2', 'arenalaws', 'arenarun', 'arenatoys'];

test("this evening's own part is asked first, silence is no answer, and a duel or the practice is never asked", () => {
  const said = [], { first, all, gather } = askers([null, { hooks: { a: () => 1, g: () => ({ x: 1 }) } }], [{ hooks: { a: () => undefined, t: () => said.push('p') } }, { hooks: { a: () => 0, g: () => ({ y: 2 }) } }, {}]);
  assert.equal(first('a', {}), 0); assert.equal(first('a', { law: 1 }), 1); assert.equal(first('a', { law: 7 }), 0); assert.equal(first('nobody', {}), undefined); assert.deepEqual(gather('g', { law: 1 }), { x: 1, y: 2 }); assert.deepEqual(gather('g', { duel: true }), {});
  for (const off of [{ duel: true, law: 1 }, { train: true, law: 1 }]) { assert.equal(first('a', off), undefined); all('t', off); } assert.equal(said.length, 0); all('t', {}); assert.equal(said.length, 1);
});

test('every name that is used exists, and the other way round', async () => {
  for (const dir of ['shared', 'src']) { const src = read(`${dir}/arena.js`), names = new Set([...src.matchAll(/(?<!\w|(?<!\.\.)\.)(?:first|all|gather)\('(\w+)'/g)].map((m) => m[1])); assert.ok(names.size > 20, `${dir}: ${names.size}`);
    for (const f of dir === 'shared' ? [...PARTS, 'arenaboss', 'arenafeel', 'arenafoes'] : PARTS) for (const n of dir === 'shared' ? Object.keys((await import(`../shared/${f}.js`)).hooks) : [...read(`${dir}/${f}.js`).matchAll(/^ {2}(?:async )?(\w+)(?:\(|: )/gm)].map((m) => m[1])) assert.ok(names.has(n) || (dir === 'src' && /^(on|did)_\w+$/.test(n)), `${dir}/${f}.js: ${n}`); }
});

test('what a part answers is what happens', async () => {
  const [view, hit, laws] = await Promise.all(['view', 'hit', 'laws'].map((n) => import(`../shared/arena${n}.js`))), keep = [view, hit, laws].map((m) => ({ ...m.hooks })); let t = 1000, seed = 5; const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const wipe = () => [view, hit, laws].forEach((m) => { for (const k in m.hooks) delete m.hooks[k]; }), play = (n) => { const log = [], a = new Arena({ game: 'zombies', now: () => t, rand, send: (i, m) => i || log.push(m) }); for (const q of a.timers) clearTimeout(q); a.timers.clear(); a.after = () => {}; a.started = a.live = true; a.bot(1); a.p[0].v = KNOWS; a.p[0].n = n; return { a, log, go(k) { while (k--) { t += 100; a.step(0.1); } } }; };
  wipe(); view.hooks.pause = () => 2.5; view.hooks.place = (a, p, kind, what) => (what === 'one' ? [0, 2.5] : undefined); view.hooks.beside = (a, p, o) => (o.state ? undefined : [-4, 5]); hit.hooks.reach = (a, p, e, k, ids) => { ids.push(77); return { far: 9 }; }; laws.hooks.evening = (a) => (a.p[0].n === EVENING.late ? ((a.law = 9), true) : undefined); laws.hooks.waves = (a) => (a.law ? true : undefined); // looked up once, at the first question
  const s = play(EVENING.again); s.a.evening(); assert.ok(!s.a.law); s.a.next = 0.1; s.go(3); s.a.mon.clear(); s.a.pace = 0; s.go(1); const m = [...s.a.mon.values()].at(-1); assert.deepEqual([m.x, m.z], [0, 2.5]); s.a.p[0].safe = s.a.p[1].safe = Infinity; s.go(40); assert.ok(Math.hypot(s.a.p[1].x + 4, s.a.p[1].z - 5) < 0.7, `${s.a.p[1].x} ${s.a.p[1].z}`); assert.ok(clear(0, 2.5, 0, 2.5, [false, false]));
  s.a.mon.clear(); s.a.left = 0; s.a.next = 0; s.go(1); assert.ok(Math.abs(s.a.next - s.a.T - 2.5) < 0.01); s.a.mon.clear(); s.a.event(0, { k: 'p', m: 'jab', s: 1, a: 0 }); const hit_ = s.log.findLast((q) => q.k === 'punch' && q.who === 0); assert.equal(hit_.far, 9); assert.deepEqual(hit_.ids, [77]);
  const l = play(EVENING.late); l.a.evening(); assert.equal(l.a.law, 9); l.a.next = 0.1; l.go(20); assert.equal(l.a.wave, 0, 'its own plan'); assert.equal(l.a.mon.size, 0); const old = play(EVENING.late); old.a.p[0].v = 1; old.a.evening(); assert.ok(!old.a.law, 'a page from before gets what it knows');
  wipe(); [view, hit, laws].forEach((m, i) => Object.assign(m.hooks, keep[i]));
});

test('whatever a boss is in the middle of when he falls, only plain data goes out to the pages', () => {
  let seed = 5; const log = [], rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647, bosses = KINDS.flatMap((k, i) => (k.boss ? [i] : [])); assert.ok(bosses.length >= 4);
  for (const kind of bosses) for (const how of [0, 3]) {
    const a = new Arena({ game: 'zombies', now: () => 0, rand, send: (i, m) => i || log.push(structuredClone(m)), onEnd() {} }); a.after = () => {}; a.live = true; a.wave = 8; const m = a.spawn(kind, [0, 10]); m.wait = 0;
    m.end = () => 0; m.hp = 1; a.how = how; for (let n = 0; n < 9 && a.mon.has(m.id); n++) { m.hp = 0.01; m.firm = 0; a.hit(m, 1e9, a.p[0], 0); } const d = log.findLast((x) => x.k === 'die' && x.id === m.id); assert.ok(d, KINDS[kind].id); assert.equal(typeof d.end, 'undefined'); a.stop();
  }
});
