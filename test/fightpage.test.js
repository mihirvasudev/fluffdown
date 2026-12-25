// The page's side of Super fight without a page: what the screen says and when, and where the camera may stand. The real methods run, only the pictures and sounds are missing.
import test from 'node:test'; import assert from 'node:assert/strict'; import * as mod from 'node:module';
import { flat } from '../src/fightgags.js';
const can = !!mod.registerHooks; let FightGame, seats; const nothing = new Proxy(function () {}, { get: (t, k) => (k === Symbol.toPrimitive ? () => 0 : k === Symbol.iterator ? function* () {} : k === 'then' ? undefined : nothing), set: () => true, apply: () => nothing, construct: () => nothing });
if (can) {
  mod.registerHooks({ load: (url, ctx, next) => (/\.css$/.test(url) ? { format: 'module', source: '', shortCircuit: true } : next(url, ctx)) }); const put = (k, v) => Object.defineProperty(globalThis, k, { value: v, configurable: true, writable: true });
  put('matchMedia', () => ({ matches: false, addEventListener() {} })); put('navigator', { userAgent: '', maxTouchPoints: 0 }); put('window', globalThis); put('location', { hostname: 'x', search: '', href: '' }); put('localStorage', {}); put('innerWidth', 390); put('innerHeight', 844); put('addEventListener', () => {}); put('getComputedStyle', () => ({ fontSize: '20px' })); put('document', { createElement: () => nothing, addEventListener() {}, documentElement: nothing, body: nothing, querySelector: () => null });
  ({ FightGame, seats } = await import('../src/fight.js'));
}
const t_ = (name, f) => test(name, { skip: !can && 'needs a newer node' }, f);
const page = (x = {}) => { const G = Object.create(FightGame.prototype), fine = { offsetHeight: 20, offsetWidth: 40, style: {}, classList: { add() {}, remove() {}, toggle() {} } }; for (const k of ['mode', 'set']) Object.defineProperty(G, k, { value: k === 'set' ? 'tap' : 'touch' }); return Object.assign(G, { app: { audio: nothing }, W: { calm: false }, fx: nothing, $: { ...Object.fromEntries(['cue', 'cueW', 'cueI', 'cueS', 'cueH', 'words'].map((k) => [k, nothing])), tip: { ...fine }, root: { dataset: {} }, alarm: {}, alarmS: [] }, f: [{ i: 0, act: null }, { i: 1, act: null, style: {}, chest: {} }], tips: { say: () => true }, said: new Set(), cue: null, mineT: 0, sweep() {}, slowmo() {}, combo() {} }, x); };

t_('no alarm over your own big moment: his blow would land after yours, and yours stops it', () => {
  const now = performance.now(), warned = (m, hit, end, x) => { const G = page(x); G.f[0].act = { k: 'hit', m, st: 0, hit }; G.warn('kick', end); return !!G.cue; };
  for (const m of ['final', 'blast']) { assert.equal(warned(m, now + 700, now + 1200), false, m); assert.equal(warned(m, now + 1400, now + 1200), true, 'his comes first'); assert.equal(warned(m, now + 700, now + 1200, { mineT: now }), true, 'the referee has not said yes yet'); }
  assert.equal(warned('jab', now + 200, now + 1200), true, 'a jab does not stop a kick'); const G = page(); G.warn('kick', now + 1200); assert.ok(G.cue);
});
t_('one tip, then ten seconds to look. Only "take a breath" may always be said', () => {
  const G = page(), real = performance.now; let now = 1e5; performance.now = () => now; try { G.tell('one'); assert.equal(G.$.tip.textContent, 'one'); now += 5000; G.tell('two'); assert.equal(G.$.tip.textContent, 'one'); G.restText = 'breathe'; G.tell('breathe'); assert.equal(G.$.tip.textContent, 'breathe'); now += 10001; G.tell('two'); assert.equal(G.$.tip.textContent, 'two', 'and it was not forgotten'); now += 10001; G.tell('one'); assert.equal(G.$.tip.textContent, 'two', 'nothing twice'); } finally { performance.now = real; }
});
t_('a thumb that is hammering does not hit the button that has just appeared under it', () => {
  const G = page(), now = performance.now(); assert.equal(G.meant('step'), 'step'); G.need1 = now; assert.equal(G.meant('step'), 'punch'); assert.equal(G.meant('power'), 'power'); assert.equal(G.meant('block'), 'block'); G.need1 = now - 700; assert.equal(G.meant('step'), 'step');
});
t_('the camera never stands in the stands or behind them', () => {
  const at = (x, z) => seats({ x, z }); for (const [x, z] of [[0, -12], [0, -15.3], [10, 0], [-10, 3], [11, 8], [0, 18]]) assert.ok(at(x, z), `${x} ${z}`); for (const [x, z] of [[0, 8], [0, -11], [7, 0], [-7.6, -5], [8.5, 9]]) assert.ok(!at(x, z), `${x} ${z}`);
});
test('a throw looks the same three times, and from then on it is another picture every time', () => {
  for (const n of [1, 2, 3]) assert.deepEqual(flat(n), {}); const l = [4, 5, 6, 7, 8, 9].map(flat); assert.ok(l[0].turn && !l[0].wide); for (let i = 1; i < l.length; i++) { assert.notEqual(l[i].turn, l[i - 1].turn); assert.notEqual(l[i].wide, l[i - 1].wide); } for (const a of l) assert.ok(a.turn ? a.way === 1 || a.way === 2 : a.way === undefined); assert.equal(flat(10).turn, flat(4).turn);
});
t_('only for a rival: for whoever is thrown by him it stays the same', () => { const cat = { x: 0 }, G = page({ R: { behind: () => cat } }); for (let i = 0; i < 6; i++) assert.equal(G.hurl({ i: 0, face: -1, z: 1 }).turn, 0); for (let i = 0; i < 3; i++) assert.equal(G.hurl({ i: 1, face: 1, z: -1 }).turn, 0); assert.ok(G.hurl({ i: 1, face: 1, z: -1 }).turn); });
t_('a slow phone: whoever is needed before his entrance is over stands in the ring at once', async () => {
  const src = (await import('node:fs')).readFileSync(new URL('../src/fight.js', import.meta.url), 'utf8'), line = src.match(/if \(this\.unseen[^\n]*?\} \/\//)?.[0].slice(0, -3), hide = src.match(/this\.unseen = u [^;]+;/)?.[0]; assert.ok(line && hide);
  const f = (act, gone = false) => { const x = { act, gone, y: 14, rig: { visible: false } }; new Function('u', hide).call(x, -1); new Function(line).call(x); return x; };
  assert.equal(f({ k: 'enter' }).rig.visible, false, 'still on his way'); for (const act of [{ k: 'show' }, { k: 'hit' }, null]) { const x = f(act); assert.equal(x.rig.visible, true); assert.equal(x.y, 0); } assert.equal(f({ k: 'show' }, true).rig.visible, false, 'whoever has gone has gone');
});
