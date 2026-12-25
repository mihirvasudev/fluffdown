// One broken part must never stop the game. Everything in here once happened to somebody: see the comments.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { oops, safe } from '../src/oops.js';
import { Audio } from '../src/audio.js';
import { SONGS } from '../shared/songs.js';
const text = (f) => fs.readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8'), told = []; globalThis.reportError = (e) => told.push(e); const heard = () => told.splice(0).map((e) => `${e.name}: ${e.message}`);

// ---------- sound ----------
/** A made-up audio machine, as strict as the real ones: a time before zero is a RangeError, something that is not a number a TypeError. */
function paper(state = 'running', clock = 0) {
  const num = (v) => { if (typeof v !== 'number' || !Number.isFinite(v)) throw new TypeError('The provided float value is non-finite.'); return v; }, time = (t) => { if (num(t) < 0) throw new RangeError(`Time must be a finite non-negative number: ${t}`); return t; };
  const param = (v = 0) => { const p = { get value() { return v; }, set value(x) { v = num(x); }, cancelScheduledValues(t) { time(t); return p; }, setTargetAtTime(x, t) { num(x); time(t); return p; } }; for (const k of ['setValueAtTime', 'linearRampToValueAtTime', 'exponentialRampToValueAtTime']) p[k] = (x, t) => { num(x); time(t); if (k[0] === 'e' && x === 0) throw new RangeError('never to zero'); return p; }; return p; };
  const node = (o = {}) => ({ connect: (n) => n, disconnect() {}, ...o }), c = { state, currentTime: clock, sampleRate: 48000, destination: {}, made: [], woken: 0, async resume() { c.woken++; } };
  const source = (o) => { const s = node({ ...o, start(t = 0, off = 0) { if (s.on) throw new DOMException('started twice', 'InvalidStateError'); time(t); time(off); s.on = true; s.at = t; c.made.push(s); }, stop(t = 0) { if (!s.on) throw new DOMException('never started', 'InvalidStateError'); time(t); } }); return s; };
  return Object.assign(c, { createGain: () => node({ gain: param(1) }), createDynamicsCompressor: () => node({ threshold: param(), ratio: param(), attack: param(), release: param() }), createAnalyser: () => node({ getByteFrequencyData() {} }), createConvolver: () => node(), createDelay: () => node({ delayTime: param() }), createBiquadFilter: () => node({ frequency: param(350), Q: param(1), detune: param() }), createBuffer: (n, l, r) => ({ duration: l / r, getChannelData: () => new Float32Array(l) }), createBufferSource: () => source({ playbackRate: param(1) }), createOscillator: () => source({ frequency: param(440), detune: param() }) });
}
const G = globalThis;
/** The sound of the game on that machine, with a clock of our own. go(ms, audio): so much time passes in the game, and as much (or less) for the loudspeaker. */
function band(t) {
  let tick = () => {}, ms = 1e5; t.mock.method(performance, 'now', () => ms); t.mock.method(G, 'setInterval', (f) => { tick = f; return 0; }); t.mock.method(G, 'setTimeout', () => 0); t.mock.method(G, 'fetch', async () => ({ ok: false })); let c; G.AudioContext = function () { return (c = paper()); }; t.after(() => { delete G.AudioContext; });
  const a = new Audio(); a.unlock(); return { a, get c() { return c; }, go(n, d = n) { for (let i = 0; i < n; i += 25) { ms += 25; if (i < d && c.state === 'running') c.currentTime += 0.025; tick(); } } };
}
test('music that should have begun long ago never asks for a time before zero', (t) => { // 24 December: a phone where the loudspeaker was slow to wake. The dance lesson begins 15 beats in, the clock stood at 0, and every step was "-0.0001 seconds", forty times a second
  const { a, c, go } = band(t), all = [...SONGS.map((s) => s.id), 'lounge', 'court', 'fright', 'ring', 'tinsel'], from = [-90000, -7600, -1234, -0.1, 0, 3800];
  for (const id of all) for (const f of id === 'peach' || id === 'court' ? from : [-7600.3]) for (const state of ['suspended', 'interrupted', 'running']) { c.currentTime = 0; c.state = state; a.play(id, performance.now() + f, { lounge: 'lounge', tinsel: 'lounge', court: 'court', fright: 'court', ring: 'court' }[id]); go(100, 0); c.state = 'running'; go(700); assert.deepEqual(heard(), [], `${id} from ${f}, ${state}`); }
  assert.ok(c.made.length > 1000, 'and something was played');
  a.songs = { ring: { buf: { secs: 76.8, lead: 0.025, loops: true } }, peach: { buf: { secs: 90, lead: 0.025 } } }; for (const id of ['ring', 'peach']) for (const f of from) { c.currentTime = 0; const n = c.made.length; a.play(id, performance.now() + f, id === 'ring' ? 'court' : undefined); go(300, 0); go(400); a.stop(); assert.deepEqual(heard(), [], `the recording of ${id} from ${f}`); assert.ok(c.made.length > n || f < -76800); }
});
test('every effect and every toy can be played the moment the machine is switched on', (t) => {
  const { a } = band(t), src = text('audio.js'), names = [...new Set([...src.matchAll(/n === '([^']+)'/g)].map((m) => m[1]))]; assert.ok(names.length > 35, `${names.length}`); a.play('peach', performance.now() - 5000);
  for (const n of names) for (const x of [0, 1, 2, 3]) { a.fx(n, x); a.toys = []; a.toy(n, { semi: x * 3 - 5, vol: 0.4, secs: 0.5 + x }); a.toys = []; assert.deepEqual(heard(), [], n); } a.flinch(); a.hush(true); a.hush(false); a.stop(); assert.deepEqual(heard(), []);
});
test('a loudspeaker that wakes late finds the music where the game is, not where it stopped', (t) => {
  const { a, c, go } = band(t), off = () => Math.abs((performance.now() - a.playing.from) / 1000 - (c.currentTime - a.playing.t0)); a.play('peach', performance.now() + 500); go(3000, 0); assert.ok(off() > 2.5, 'it stood still for three seconds'); go(100); assert.ok(off() < 0.05, `${off()}`); const p = a.playing; go(3000); assert.equal(a.playing, p, 'once is enough');
  c.state = 'interrupted'; go(8000); c.state = 'running'; go(100); assert.ok(off() < 0.05, 'after a phone call too'); a.play('lounge', undefined, 'lounge'); const l = a.playing; go(2000, 0); go(500); assert.equal(a.playing, l, 'in town nothing dances to it, so nothing jumps'); assert.deepEqual(heard(), []);
});
test('what nobody could hear is not kept for later', (t) => {
  const { a, c, go } = band(t); c.state = 'suspended'; a.unlock(); a.fx('pop'); assert.equal(c.made.length, 1, 'the very first tap is waited for'); go(1500); for (let i = 0; i < 50; i++) { a.fx('hit', 1); a.toy('boop'); } assert.equal(c.made.length, 1); assert.equal(c.woken, 1); c.state = 'running'; a.fx('hit', 0); assert.ok(c.made.length > 1);
});
test('no sound machine, a broken one, or one that is refused: the game does not notice', (t) => {
  const play = (a) => { for (let i = 0; i < 9; i++) { a.unlock(); a.play('lounge', undefined, 'lounge'); a.fx('pop'); a.say('win', true); a.toy('bell'); a.flinch(); a.hush(true); a.setVolume(0.4); a.need('fight'); a.more(); a.tick(); a.stop(); } assert.equal(a.on, false); assert.equal(a.levels().length, 16); assert.ok(Number.isFinite(a.kickNow())); };
  band(t); delete G.AudioContext; play(new Audio()); assert.deepEqual(heard(), [], 'none at all is nothing to complain about');
  let n = 0; G.AudioContext = function () { n++; throw new DOMException('no more machines', 'NotSupportedError'); }; play(new Audio()); assert.equal(n, 3, 'three tries, then it is quiet'); heard(); G.AudioContext = function () { return { ...paper(), createConvolver() { throw new TypeError('blocked'); } }; }; play(new Audio()); assert.ok(heard().length <= 3);
  // it breaks while it is running
  G.AudioContext = function () { return paper(); }; const a = new Audio(); a.unlock(); assert.equal(a.on, true); a.an.getByteFrequencyData = () => { throw new TypeError('gone'); }; for (let i = 0; i < 100; i++) assert.equal(a.levels().length, 16); assert.ok(heard().length <= 3);
});

// ---------- the page ----------
/** One function of src/main.js, alone in the world: every name it uses and we do not give is a thing that does nothing. */
function alone(name, env) {
  const m = new RegExp(`^function ${name}\\([^]*?^}`, 'm').exec(text('main.js')); assert.ok(m, `src/main.js has a function ${name}`); const dumb = new Proxy(function () {}, { get: (t, k) => (k === Symbol.toPrimitive ? () => '' : dumb), apply: () => undefined, set: () => true });
  return new Function('env', `with (env) { ${m[0]}; return ${name}; }`)(new Proxy(env, { has: (t, k) => k !== name && typeof k === 'string', get: (t, k) => (k === Symbol.unscopables ? undefined : k in t ? t[k] : k in G ? G[k] : dumb), set: (t, k, v) => { t[k] = v; return true; } }));
}
test('a lesson does not trip over news from the town, nor over a line that breaks', () => { // 24 December, a computer far away: the town was still talking while the lesson had begun. A lesson has no link, and each word was a TypeError
  const lesson = { over: false }, seen = [], app = { town: null, room: null, link: null, wait: null, game: lesson, guide: lesson, mode: 'guide', build: 'v' }, onNet = alone('onNet', { app, pals: { msg: () => false }, $: () => null, busy: () => false, isGame: () => true, home: () => seen.push('home'), closeDialog: () => seen.push('closeDialog'), play: () => seen.push('play') });
  for (const t of ['news', 'in', 'out', 'walk', 'say', 'act', 'ball', 'ask', 'no', 'lolly', 'town', 'grow', 'left', 'emote', 'again', 'start', 'ev', 'end', 'offline', 'seed', 'ranks', 'hello', 'something new']) assert.doesNotThrow(() => onNet({ t, l: [], v: 'v', i: 1, id: 2 }), t); assert.deepEqual(seen, [], 'and the lesson goes on');
  app.link = { local: false }; app.guide = null; app.mode = 'game'; onNet({ t: 'ev' }); assert.deepEqual(seen, ['play'], 'a real match hears its referee'); onNet({ t: 'offline' }); assert.equal(seen[1], 'home');
});
test('a picture that cannot be drawn does not stop the ones after it', () => {
  let asked = 0, drawn = 0; const world = { t: 0, update(dt) { drawn++; world.t += dt; } }, app = { fps: 60, town: { update() { throw new TypeError('a hat is missing'); } } }, env = { app, world, last: 0, selfT: 0, oops, safe, requestAnimationFrame: () => asked++, picture: (dt) => app.town.update(dt), camCard: { update() { throw new TypeError('the little picture broke'); } } }, frame = alone('frame', env);
  for (let i = 1; i <= 60; i++) assert.doesNotThrow(() => frame(i * 16)); assert.equal(asked, 60); assert.equal(drawn, 60, 'the world is drawn all the same'); assert.ok(heard().length <= 6);
  app.town.update = (dt) => { world.update(dt); throw new TypeError('after it was drawn'); }; drawn = 0; frame(1000); assert.equal(drawn, 1, 'never twice'); heard();
});
test('a page that is being translated keeps its buttons', () => { // the browser wraps every word in an element of its own, so the thing under the finger is no longer the button
  for (const f of fs.readdirSync(new URL('../src/', import.meta.url)).filter((n) => n.endsWith('.js'))) assert.doesNotMatch(text(f), /\be\.target\.dataset\b/, `${f}: use e.target.closest('[data-…]')`);
});
// The last one, because it uses up all the room for new kinds of errors, and then the tests above would hear of none.
test('an error is told, but the same one three times at most, and the game goes on', () => {
  let n = 0; for (let i = 0; i < 500; i++) assert.equal(safe(() => { n++; throw new TypeError('every picture'); }, 'or'), 'or'); assert.equal(n, 500); assert.equal(heard().length, 3); assert.equal(safe(() => 7, 'or'), 7);
  const mute = { name: 'NotSupportedError', message: 'no more machines', stack: '' }; safe(() => { throw mute; }); oops(mute); const [a, b] = told; assert.deepEqual(heard(), ['NotSupportedError: no more machines', 'NotSupportedError: no more machines']); for (const e of [a, b]) assert.match(e.stack.split('\n')[1], /oops\.test\.js:\d+:\d+/, 'an error that does not know its place gets the one where it was caught, not the one that tells it');
  for (let i = 0; i < 90; i++) oops(Object.assign(new Error('x'), { stack: `Error: x\n at f (https://f.com/assets/main-abcdefgh.js:${i + 1}:9)` })); assert.ok(told.length <= 41, `${told.length} kinds`); heard(); for (const e of [undefined, null, 'text', {}]) assert.doesNotThrow(() => oops(e)); heard();
});
