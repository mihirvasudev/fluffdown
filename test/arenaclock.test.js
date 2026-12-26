// The real loop of the referee, and who may write what: the parts (shared/arena*.js) all write into the same match.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { Arena, EVENING, KNOWS } from '../shared/arena.js';

const dice = (s) => () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
/** Nothing is stepped by hand here: start() sets the loop going, and only the clock on the wall moves. */
function real(timers, o, seed = 4) {
  timers.enable({ apis: ['setTimeout', 'setInterval', 'Date'], now: 1.8e12 }); const a = new Arena({ day: new Date(2026, 5, 1), now: () => Date.now(), rand: dice(seed), send: () => {}, ...o });
  a.bot(1); a.start(); a.event(0, { k: 'm', v: KNOWS, n: EVENING.first, w: 1 }); const wait = (secs, each) => { for (let i = 0; i < secs * 10; i++) { timers.tick(100); each?.(); } }; wait(5); assert.ok(a.live);
  /** Game time against the clock, second by second, so that being too slow later cannot hide being too fast before. */
  const same = (what, secs, each) => { const T0 = a.T; let from = a.T; for (let s = 1; s <= secs; s++) { wait(1, each); assert.ok(!a.over, `${what}: over after ${s} s`); assert.ok(Math.abs(a.T - from - 1) < 0.11, `${what}: second ${s} took ${(a.T - from).toFixed(2)}`); from = a.T; } assert.ok(Math.abs(a.T - T0 - secs) < 0.2, `${what}: ${secs} s took ${(a.T - T0).toFixed(1)}`); };
  return { a, same, well: () => { for (const p of a.p) { p.hp = p.max; p.safe = a.T + 9; } } };
}

test('the night goes as fast as the clock on the wall: in every wave and in the breaks', (t) => {
  const { a, same, well } = real(t.mock.timers, { game: 'zombies' }); assert.ok(a.full); const none = () => { for (const m of [...a.mon.values()]) a.mon.delete(m.id); a.left = 0; };
  const to = (w) => { none(); a.law = 0; /* a special wave has its own way of ending */ a.wave = w - 1; a.next = a.T + 0.1; }; let rest = 0;
  for (let w = 1; w <= 15; w++) { to(w); same(`wave ${w}`, 40, well); assert.ok(a.wave >= w); if (w % 4 === 1) { none(); a.pace = 0; same(`the break after wave ${w}`, 6, () => { well(); if (a.next > a.T) rest++; }); } } assert.ok(rest > 40, 'there were breaks');
  a.dusk = true; for (const p of a.p) p.stay = !!p.bot; a.event(0, { k: 'bed', n: 1 }); assert.ok(a.went, 'it goes on'); for (let w = 16; w <= 21; w++) { to(w); same(`wave ${w}`, 40, well); } a.stop();
});
test('so do the duel and the practice', (t) => {
  const d = real(t.mock.timers, { game: 'blast' }); d.same('duel', 60, d.well); d.a.stop(); t.mock.timers.reset();
  const p = real(t.mock.timers, { game: 'zombies', train: true }); p.same('practice', 120, p.well); p.a.stop();
});

/** What a part may change of the match itself. Everything else that arena.js or match.js keeps for itself has to have another name in a part: twice in one evening the same name meant two things. */
const SHARED = ['boss', 'bosses', 'goo', 'how', 'last', 'left', 'mini', 'next', 'pace', 'saved', 'sent', 'short', 'theme', 'wave'];
const read = (f) => readFileSync(new URL(`../shared/${f}`, import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
const writes = (s, who) => new Set([...s.matchAll(new RegExp(`\\b${who}\\.(\\w+)\\s*(?:(?:[-+*/%|&]|\\?\\?|\\|\\||&&)?=(?![=>])|\\+\\+|--)`, 'g'))].map((m) => m[1]));
test('no part writes a field of the match that is not on the list', () => {
  const core = ['arena.js', 'match.js'].map(read), own = new Set(core.flatMap((s) => [...writes(s, 'this'), ...[...s.matchAll(/^ {2}(?:async )?(\w+)\([^)]*\) \{/gm)].map((m) => m[1])])); for (const k of ['lastT', 'T', 'mon', 'end', 'step', 'me']) assert.ok(own.has(k), `${k} belongs to the match`);
  const parts = readdirSync(new URL('../shared/', import.meta.url)).filter((f) => /^arena.+\.js$/.test(f)), bad = [], used = new Set(); assert.ok(parts.length > 10);
  for (const f of parts) { const s = read(f); assert.ok(!/Object\.assign\(a,/.test(s), `${f}: writes to the match one field at a time`); for (const k of writes(s, 'a')) if (own.has(k)) { used.add(k); if (!SHARED.includes(k)) bad.push(`${f}: a.${k}`); } }
  assert.deepEqual(bad, [], 'give it a name of its own'); assert.deepEqual(SHARED.filter((k) => !used.has(k)), [], 'nobody needs these any more');
});
