import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Gentle, GENTLE, HOLD, WIDE, holdGLSL, hold, noDeepRed, NO_DEEP_RED, RED, SWEEP, SWEEP_GLSL, sweep } from '../src/gentle.js';
import { FENCE } from '../src/fair.js';
import { R } from '../shared/fair.js';

const clock = () => { const c = () => c.t; c.t = 0; return c; };
/** The most that lit up in any one second. */
const most = (at) => Math.max(0, ...at.map((t) => at.filter((q) => q >= t && q < t + 1000).length));

test('however often something hits, no more than two big marks a second light up in full', () => {
  for (const step of [7, 16, 55, 90, 130, 280, 333, 700]) {
    const c = clock(), g = new Gentle(c), lit = []; let last = -99;
    for (; c.t < 20000; c.t += step) if (g.mark(400, true) === 1 && c.t - last >= GENTLE.same) { last = c.t; lit.push(c.t); }
    assert.ok(lit.length > 8, `${step}: they do light up`); assert.ok(most(lit) <= 2, `${step}: ${most(lit)} in a second`);
  }
});
test('marks and bodies share the same allowance, and a great moment makes the others wait', () => {
  const c = clock(), g = new Gentle(c); assert.equal(g.ask(true), true); c.t = 200; assert.equal(g.ask(), true); c.t = 400; assert.ok(g.mark(400, true) < 0.2); assert.equal(g.ask(), false);
  assert.equal(g.ask(true), true, 'a great moment always may'); c.t = 2000; assert.equal(g.mark(400, true), 1);
});
test('small marks and people far away cost nothing', () => {
  const c = clock(), g = new Gentle(c); for (; c.t < 3000; c.t += 60) { assert.equal(g.mark(40, true), 1); } assert.equal(g.at.length, 0);
});
test('what is refused, dull or quick and many is drawn small enough not to count', () => {
  const c = clock(), g = new Gentle(c); g.ask(); c.t = 100; g.ask(); c.t = 200;
  for (const px of [100, 300, 2000]) { assert.ok(px * g.mark(px, true) <= GENTLE.small + 0.01); assert.ok(px * g.mark(px, false) <= GENTLE.dot + 0.01); }
  assert.ok(3000 * new Gentle(c).mark(3000, true) <= 400.01, 'and none hides the whole picture');
  c.t = 9000; assert.ok(500 * g.mark(500, true, true) <= GENTLE.small + 0.01); assert.equal(g.mark(NaN, true), 1); assert.equal(g.mark(0, true), 1);
});
/** Turns of at least a tenth of full brightness, as the rule for flashes counts them. */
const turns = (l) => { let e = l[0], way = 0; const at = []; l.forEach((v, i) => { if (way ? (v - e) * way > 0 : false) e = v; else if (Math.abs(v - e) >= 0.1) { way = Math.sign(v - e); e = v; at.push(i / 60); } }); return Math.max(0, ...at.map((t) => at.filter((q) => q >= t && q < t + 1).length)); };
const film = (want, dt = 1 / 60) => { const s = { ref: want(0), tk: 1, way: 0 }, out = []; for (let i = 0; i < 1200; i++) out.push(hold(s, want(i * dt), dt)); return out; };
test('whatever a cell wants to show, it never turns more than six times in a second', () => {
  const noise = Array.from({ length: 3000 }, (_, i) => Math.abs(Math.sin(i * 78.233) * 43758.5453) % 1);
  for (const hz of [2, 3.5, 5, 8, 12, 15, 20, 30]) { assert.ok(turns(film((t) => t * hz % 1 < 0.5 ? 0.9 : 0.02)) <= 6, `square ${hz}`); assert.ok(turns(film((t) => 0.5 - 0.5 * Math.cos(t * hz * 6.283))) <= 6, `wave ${hz}`); }
  for (const n of [1, 3, 7, 11]) assert.ok(turns(film((t) => noise[Math.floor(t * 60 / n)])) <= 6, `noise ${n}`);
});
test('single moments and slow changes come through untouched', () => {
  const same = (w) => film(w).forEach((o, i) => assert.ok(Math.abs(o - w(i / 60)) < 1e-9, `at ${i}`));
  same((t) => t > 2 && t < 2.1 ? 1 : 0.1); same((t) => t % 2 < 0.1 ? 1 : 0.1); same((t) => 0.5 + 0.4 * Math.sin(t * 3)); same((t) => t < 5 ? 0.02 : 0.9);
});
test('it only ever takes light away, and the graphics card follows the same numbers', () => {
  const w = (t) => 0.5 + 0.5 * Math.sin(t * 40); film(w).forEach((o, i) => assert.ok(o <= w(i / 60) + 1e-9)); for (const h of [HOLD, WIDE]) for (const n of [h.step, h.rate, h.cap]) assert.ok(holdGLSL(h).includes(n.toFixed(3)));
});
test('no red in a game is so deep that the rule for red flashes begins', () => {
  for (const c of [[1, 0, 0], [0.905, 0.051, 0.025], [0.3, 0.02, 0.01], [0.2, 0, 0.04]]) { const [r, g, b] = noDeepRed(c); assert.equal(r, c[0]); assert.ok(r / (r + g + b) < 0.79, `${c}`); }
  assert.deepEqual(noDeepRed([0.5, 0.5, 0.2]), [0.5, 0.5, 0.2]); assert.ok(NO_DEEP_RED.includes(RED.toFixed(3)));
});
test('the strip of eyes before a super changes only together with the camera', () => {
  const css = readFileSync(new URL('../src/tennis.css', import.meta.url), 'utf8'), js = readFileSync(new URL('../src/tennis.js', import.meta.url), 'utf8');
  assert.ok(js.includes('if (k < 0.52)') && js.includes('if (k >= 0.52 && !this.cine.named)') && js.includes("classList.add('named')")); assert.ok(css.includes('.tg .cine.named .eyes{visibility:hidden}'));
  for (const m of css.split('@media (prefers-reduced-motion')[0].matchAll(/\.eyes(?: i)?\{[^}]*\}/g)) assert.ok(!m[0].includes('animation'), m[0]); assert.ok(js.includes('W.still = 1') && js.includes('W.still = 2') && js.includes('this.W.still = 0'));
});
test('the camera jumps in the same picture as the strip, big words come with a cut and no dot fills the lens', () => {
  const read = (f) => readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8'), css = read('tennis.css'), js = read('tennis.js'), sup = js.slice(js.indexOf('  super(s, now) {'), js.indexOf('  cutBack() {'));
  assert.ok(!/className = [`']cine on/.test(sup)); assert.ok(js.includes('className = this.cine.on')); const word = css.match(/@keyframes tg-word\{(?:[^{}]*\{[^{}]*\})*\}/)[0], sizes = [...word.matchAll(/scale\(([\d.]+)/g)].map((m) => +m[1]);
  assert.ok(sizes.length && Math.max(...sizes) <= 1.1); assert.match(css, /\.cine\.named h3 span\{[^}]*animation:tg-word/); assert.match(css, /\.tg \.cine h4\{(?![^}]*animation)/); assert.match(css, /\.cine h3 span\{[^}]*visibility:hidden\}/); assert.match(read('fx.js'), /if\(vS<\.5\)w=min\(w,\.26\*-mv\.z/);
});
test('large pieces of the picture get brighter at most three times in any second', () => {
  for (const h of [HOLD, WIDE]) for (const hz of [3, 5, 8, 14]) {
    const s = { ref: 0.1, tk: 1, way: 0 }, ups = []; let way = 0; for (let i = 0; i < 600; i++) { const t = i / 60; hold(s, 0.3 + 0.2 * Math.sin(t * hz * 6.283), 1 / 60, h); if (s.way && !way) ups.push(t); way = s.way; }
    for (const t of ups) assert.ok(ups.filter((q) => q >= t && q < t + 1).length <= 3, `${h.cell} ${hz}`);
  }
});
test('whoever is shot gets a quarter lighter at most, three times a second for everybody together, and not at all when it should be calm', () => {
  for (const step of [7, 60, 90, 210, 400]) { const c = clock(), g = new Gentle(c), lit = []; let last = -99; for (; c.t < 9000; c.t += step) { const k = g.hit(150); assert.ok(k <= 0.25); if (k > 0 && c.t - last >= GENTLE.same) { last = c.t; lit.push(c.t); } assert.equal(g.hit(150, true), 0); } assert.ok(lit.length > 8 && most(lit) <= 3, `${step}: ${most(lit)}`); }
  assert.ok(new Gentle(clock()).hit(800) < 0.07, 'less the more of the picture he fills');
});
test('within one shot of a close-up nothing gets brighter, at the cut it may again', async () => {
  for (const h of [HOLD, WIDE]) { const s = { ref: 0.1, tk: 1, way: 0 }; for (let i = 0; i < 40; i++) assert.ok(hold(s, i % 9 < 4 ? 0.8 : 0.1, 0, h) <= 0.1 + h.step + 1e-9); assert.equal(hold(s, 0.8, 0.5, h), 0.8); assert.ok(holdGLSL(h).includes('dt>0.')); }
  const js = readFileSync(new URL('../src/world.js', import.meta.url), 'utf8'), shot = new Function('dt', js.match(/\n  shot\(dt\) \{(.*)\}\n/)[1]), w = { still: 0, was: 0 }, out = [0, 0, 1, 1, 1, 2, 2, 0, 0].map((n) => { w.still = n; return shot.call(w, 1); });
  assert.deepEqual(out, [1, 1, 1, 0, 0, 3, 0, 2, 1]);
  const flash = new Function(js.match(/\n  flash\(\) \{(.*)\}\n/)[1]), f = (t, lastCut) => { const o = { t, lastCut, calm: false, gentle: { ask() {} } }; flash.call(o); return !!o.impact; }; assert.ok(f(5) && f(5, 3.8) && !f(5, 4.4), 'no printed panel on top of two cuts');
});
test('dots and paper that fly right past the camera never fill the picture', () => {
  const js = readFileSync(new URL('../src/fx.js', import.meta.url), 'utf8'), dot = js.match(/if\(vS<\.5\)w=min\(w,([\d.]+)\*-mv\.z\/projectionMatrix\[1\]\[1\]\)/), paper = js.match(/o\*min\(w,max\(0\.,([\d.]+)\*z\/projectionMatrix\[1\]\[1\]\)\)/);
  for (const m of [dot, paper]) { assert.ok(m, 'both have a limit'); assert.ok(+m[1] > 0.05 && +m[1] / 2 <= 0.15, 'at most a seventh of the height'); }
});

test('a fast turn of the view takes the glare off, calm looking about and cuts change nothing', () => {
  const run = (speed, secs, s = {}, at = { y: 0 }) => { let m = 1; for (let i = 0; i < secs * 60; i++) { at.y += speed / 60; m = sweep(s, at.y, 0, 1 / 60); } return m; };
  assert.equal(run(0.9, 2), 1); assert.ok(run(2.7, 0.3) < 0.3); { const s = {}; sweep(s, 0, 0, 1 / 60); assert.equal(sweep(s, 2, 0, 1 / 60), 1, 'a cut'); assert.equal(sweep(s, 2 + Math.PI * 2, 0, 1 / 60), 1, 'once round is nowhere'); }
  { const s = {}, at = { y: 0 }; run(2.7, 0.5, s, at); assert.ok(run(-2.7, 0.1, s, at) < 0.25, 'there and back is one turn'); assert.ok(run(0, 0.3, s, at) < 0.5, 'it returns slowly'); assert.ok(run(0, 4, s, at) > 0.98); }
  assert.ok(SWEEP_GLSL.includes(SWEEP.knee.toFixed(2))); for (const f of ['world', 'steady']) assert.ok(readFileSync(new URL(`../src/${f}.js`, import.meta.url), 'utf8').includes('uSweep)'), f);
});

test('the boards of the outer fence are nearly equally bright close up, in the light and in the shade', () => {
  assert.ok(FENCE.light - FENCE.dark < 0.1, 'less than a tenth from one board to the next is no flash'); assert.ok(FENCE.dark >= 0.08, 'and nobody walks along a black wall'); assert.ok(FENCE.light * 0.8 < 0.15, 'nor is a shadow on them much of a jump');
  assert.ok(FENCE.near >= 2 && FENCE.far <= R / 2, 'full colours from the middle of the ring'); const f = readFileSync(new URL('../src/fair.js', import.meta.url), 'utf8');
  assert.match(f, /mesh\(k\.done\(\), clay\('fair', \{ soft: calmFence \}\)\)/, 'the fair itself is painted with it');
});

test('what the page pins to the world is no picture, so no net below catches it: it fades while the view turns fast, and what you need just then stays readable', () => {
  const at = (f) => readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8'), a = at('arena.js'), css = at('arena.css'), rule = (q) => css.split('\n').find((l) => l.startsWith('.ar-') && l.includes('var(--glare') && l.split('{')[0].split(',').includes(q)) || '';
  assert.match(at('world.js'), /this\.glare = f\.uSweep\.value;/); assert.match(a, /setProperty\('--glare', v\)/);
  const pins = [...a.matchAll(/this\.pin\(\$\.(\w+), '\w+'/g)].map((m) => ({ sign: 'sign', wl: 'wl', bub: 'bub' })[m[1]] || assert.fail(`${m[1]}: what is pinned to the world needs a line in arena.css`)); assert.ok(pins.length >= 3); for (const k of [...pins, 'bm']) assert.ok(rule(`.ar-${k}`), k); assert.ok(rule('.ar-tag .plate')); for (const q of ['.ar-tag em', '.ar-wl', '.ar-bm']) assert.match(rule(q), /\.5 \+ \.5\*/, `${q} is needed`);
  const turn = (speed) => { const s = {}; let yaw = 0, k = sweep(s, 0, 0, 1 / 60); for (let i = 0; i < 15; i++) k = sweep(s, yaw += speed / 60, 0, 1 / 60); return [k, () => { for (let i = 0; i < 150; i++) k = sweep(s, yaw, 0, 1 / 60); return k; }]; };
  assert.equal(turn(0.9)[0], 1, 'a calm look around leaves them alone'); const [k, rest] = turn(3); assert.ok(k < 0.35, `a fast turn: ${k}`); assert.ok(rest() > 0.9);
});
test('at the end of a night together the big picture comes without one more flash', () => { assert.match(readFileSync(new URL('../src/main.js', import.meta.url), 'utf8'), /if \(good\) \{ if \(!team\) world\.flash\(\);/); });
test('the hole in the air has its own clock, so that it can turn slowly and pale behind the cards', async () => {
  const { portal } = await import('../src/fair.js'), t = { value: 0 }, u = portal('#37c8f0', '#7a48e0', t).userData.u; assert.equal(u.t, t); assert.equal(u.pale.value, 0); assert.notEqual(portal('#fff', '#000').userData.u.t, t);
  assert.match(readFileSync(new URL('../src/arena.js', import.meta.url), 'utf8'), /contains\('picking'\); u\.t\.value \+= dt \* \(q \? 0\.25 : 1\)/);
});
