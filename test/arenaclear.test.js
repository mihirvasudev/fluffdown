// What hangs in the world keeps clear of the buttons and the bars (src/arenaclear.js).
import test from 'node:test'; import assert from 'node:assert/strict'; import { aside, Clear } from '../src/arenaclear.js';
const R = (left, top, right, bottom) => ({ left, top, right, bottom, width: right - left, height: bottom - top }), hits = (a, b) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top, move = (b, [x, y]) => R(b.left + x, b.top + y, b.right + x, b.bottom + y);
const el = (w, h) => ({ querySelectorAll: () => [{ offsetWidth: w, offsetHeight: h }] }), stage = (gbar, own = []) => { globalThis.document = { querySelectorAll: () => gbar.map((r) => ({ getBoundingClientRect: () => r })) }; return new Clear({ T: 1, root: { querySelectorAll: () => own.map((r) => ({ getBoundingClientRect: () => r })) } }); };
test('a box that lies on something goes below it, also past the next thing, and stays where it is when nothing is there', () => {
  const b = R(100, 100, 300, 160), l = [R(250, 90, 320, 130), R(80, 140, 200, 190)], c = move(b, aside(b, l, 'down')); assert.ok(l.every((q) => !hits(c, q))); assert.equal(c.left, 100); assert.deepEqual(aside(b, [R(400, 100, 500, 160)], 'down'), [0, 0]); assert.equal(aside(b, [R(0, 0, 400, 900)], 'down', 1e9, 800), null, 'no room there');
});
test('at the edge things go sideways towards the middle, from both sides', () => { for (const [x, q] of [[800, R(690, 74, 830, 118)], [44, R(14, 74, 154, 118)]]) { const b = R(x - 40, 60, x + 40, 130), c = move(b, aside(b, [q], x > 422 ? 'left' : 'right', 844)); assert.ok(!hits(c, q) && c.top === b.top && Math.abs((c.left + c.right) / 2 - 422) < Math.abs(x - 422)); } });
test('a speech bubble stays off the buttons, off the circle with its counter, and off the sign over a portal', () => {
  for (const [W, H, g] of [[1280, 720, [R(1098, 100, 1264, 146), R(1130, 154, 1264, 200), R(1150, 208, 1264, 254)]], [844, 390, [R(690, 74, 734, 118), R(739, 74, 783, 118), R(788, 74, 832, 118)]]]) {
    const c = stage(g), bub = el(220, 80), box = (x, y) => R(x - 110, y - 80, x + 110, y + 16), ring = R(W / 2 - 40, H / 2 - 40, W / 2 + 40, H / 2 + 40); Object.assign(c.g, { cx_: W / 2, cy_: H / 2 });
    for (let x = 110; x <= W - 110; x += 10) for (let y = 150; y < 320; y += 10) { const [X, Y] = c.foot('bub', bub, x, y, W, H), b = box(X, Y); assert.ok([...g, ring].every((q) => !hits(b, q)), `${W} ${x} ${y}`); assert.ok(b.left >= 0 && b.right <= W && b.top >= 0 && b.bottom <= H); }
    c.fresh('bub'); const [sx, sy] = c.foot('sgn', el(180, 30), 200, 150, W, H); assert.deepEqual([sx, sy], [200, 150]); assert.ok(!hits(box(...c.foot('bub', bub, 220, 170, W, H)), R(110, 78, 290, 150))); c.gone('sgn'); c.fresh('bub'); assert.deepEqual(c.foot('bub', bub, 220, 170, W, H), [220, 170]);
  }
});
test('it does not jump from side to side while somebody walks about a little', () => { const c = stage([]), bub = el(180, 80); Object.assign(c.g, { cx_: 640, cy_: 360 }); let was = null, n = 0; for (let i = 0; i < 60; i++) { const [X] = c.foot('bub', bub, 640 + (i % 2 ? 6 : -6), 390, 1280, 720); if (was !== null && Math.abs(X - was) > 60) n++; was = X; } assert.ok(n <= 1, `${n}`); });
