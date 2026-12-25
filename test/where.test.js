// tools/where.mjs: from a line and column of the built game back to our own source.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { read, built, place, lies } from '../tools/where.mjs';

test('it reads what somebody types, or pastes from the numbers page', () => {
  const ok = (w) => /^[0-9a-f]{7}$/.test(w), r = (s) => read(s, ok);
  assert.deepEqual(r('main-BqadbED6.js 53:12345'), { v: '', file: 'main-BqadbED6.js', named: true, line: 53, col: 12345 }); assert.deepEqual(r('TypeError in main-BqadbED6.js 53:12345'), r('main-BqadbED6.js 53:12345')); assert.deepEqual(r('a00a182 main.js 53'), { v: 'a00a182', file: 'main.js', named: false, line: 53, col: 0 }); assert.deepEqual(r('RangeError in main.js, line 41'), { v: '', file: 'main.js', named: false, line: 41, col: 0 });
  assert.equal(r('. main.js 53:1').v, '.'); for (const s of ['', 'main.js', 'hello 53:1', '53:1']) assert.equal(r(s), null, s);
});
test('a place in the built game leads to the line it was written on', () => built('.', (l) => {
  const name = [...l.keys()].find((n) => /^main-[\w-]{8}\.js$/.test(n)), b = l.get(name), src = fs.readFileSync(new URL('../src/main.js', import.meta.url), 'utf8').split('\n'), text = b.text, lines = text.split('\n'), once = (s) => text.split(s).length === 2; let n = 0;
  src.forEach((t, i) => { for (const [, s] of t.matchAll(/'([^'\\`$]{25,})'/g)) { if (src.join('\n').split(s).length !== 2 || !once(s)) continue; const y = lines.findIndex((x) => x.includes(s)), p = place(b, y + 1, lines[y].indexOf(s)); assert.deepEqual([p.file, p.line], ['src/main.js', i + 1], s); assert.ok(p.text.slice(p.col - 1).includes(s)); n++; } });
  assert.ok(n > 8, `${n} words looked up`); const all = lies(b, lines.findIndex((x) => x.length > 20000) + 1); assert.ok(all.length > 1 && all.every(([f, from, to]) => f.endsWith('.js') && from > 0 && to >= from)); assert.deepEqual(lies(b, 99999), []); assert.equal(place(b, 99999, 1), null);
}));
