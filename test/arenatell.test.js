// The arrow to the nearest blaster for somebody who has never bought anything (src/arenarun.js).
import test from 'node:test'; import assert from 'node:assert/strict'; import mod from 'node:module';
import { SPOTS } from '../shared/fair.js';
const can = !!mod.registerHooks; let R;
if (can) { mod.registerHooks({ load: (url, ctx, next) => (/\.css$/.test(url) ? { format: 'module', source: '', shortCircuit: true } : next(url, ctx)) }); globalThis.matchMedia ??= () => ({ matches: false, addEventListener() {} }); globalThis.location ??= { hostname: 'x', search: '', href: '' }; Object.defineProperty(globalThis, 'localStorage', { value: {}, configurable: true, writable: true }); R = await import('../src/arenarun.js'); }
const S_ = (g) => R.S(g);
const game = (o = {}) => { const g = { full: true, T: 100, wave: 2, open: [false, false], who: (w) => w, me: { x: 0, z: 5, state: 0, cash: 5000, guns: [[0, 0]], perks: [] }, ...o }; g.pause = (w) => { g.wave = w; g.run_ = Object.assign(g.run_ || { k: 0, of: 1 }, { till: g.T + 30, brk: g.T }); }; return g; };
test('nobody who has bought before is told, everybody else twice a night at most and never for the whole break', { skip: !can }, () => {
  const g = game(); let n = 0; for (let w = 1; w < 9; w++) { g.pause(w); assert.equal(R.tell(g), null, 'too early'); g.T += R.TELL.after + 0.1; const s = R.tell(g); if (s) { n++; assert.equal(s.k, 'gun'); assert.ok(s.cost <= g.me.cash); } g.T += R.TELL.secs; assert.equal(R.tell(g), null, 'too long'); g.T += 20; } assert.equal(n, R.TELL.most);
  const h = game(), gun = SPOTS.findIndex((s) => s.k === 'gun'), gate = SPOTS.findIndex((s) => s.k === 'gate'); h.pause(2); h.T += R.TELL.after + 0.1; assert.ok(R.tell(h)); R.hooks.did_use(h, { i: gate, who: 0 }); R.hooks.did_use(h, { i: gun, who: 1 }); assert.ok(R.tell(h), 'a gate, or what the friend buys, is no purchase'); R.hooks.did_use(h, { i: gun, who: 0 }); assert.equal(R.tell(h), null);
  const later = game(); later.pause(2); later.T += R.TELL.after + 0.1; assert.equal(R.tell(later), null, 'another night: he knows'); delete localStorage[R.TELL.key];
});
test('the hole goes first, then there is still time for this one', { skip: !can }, () => {
  const g = game(); g.pause(2); g.portalAt = { x: 1, z: 1 }; g.T += 8; S_(g).holeT = g.T; assert.equal(R.tell(g), null); g.portalAt = null; g.T += 1; assert.ok(R.tell(g)); g.T += R.TELL.secs; assert.equal(R.tell(g), null);
});
test('no arrow without the tickets, and none outside the long night’s breaks', { skip: !can }, () => {
  const poor = game(); poor.me.cash = 10; poor.pause(2); poor.T += R.TELL.after + 0.1; assert.equal(R.tell(poor), null); const busy = game(); busy.pause(2); busy.run_.till = 0; busy.T += R.TELL.after + 0.1; assert.equal(R.tell(busy), null);
});
