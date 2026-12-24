// "Tracking didn't load", on every iPhone that did not call itself Safari (24 December 2026). MediaPipe reads the NAME of the browser and then reaches for `document`, which a worker does not have.
// The real worker and the real MediaPipe run here, under the names of the browsers people really use. Only the engine and the canvases are made up, so nothing here proves that a picture is understood: that needs a phone or the simulator.
import test from 'node:test'; import assert from 'node:assert/strict'; import { Worker as Thread } from 'node:worker_threads'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { pathToFileURL } from 'node:url';
const M = 'Mozilla/5.0 (iPhone; CPU iPhone OS 26_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko)', NAMES = { chrome: `${M} CriOS/143.0.7499.92 Mobile/15E148 Safari/604.1`, google: `${M} GSA/400.0 Mobile/15E148 Safari/604.1`, firefox: `${M} FxiOS/145.0 Mobile/15E148 Safari/605.1.15`, edge: `${M} Version/26.0 EdgiOS/143.0.0.0 Mobile/15E148 Safari/604.1`, 'edge without a version': `${M} EdgiOS/143.0.0.0 Mobile/15E148 Safari/604.1`, safari: `${M} Version/26.5 Mobile/15E148 Safari/604.1`, 'an old safari': `${M} Version/16.6 Mobile/15E148 Safari/604.1`, 'inside another app': `${M} Mobile/15E148` };
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'fd-iphone-')), root = path.resolve('src/track-worker.js'); test.after(() => fs.rmSync(dir, { recursive: true, force: true }));
// an engine that says yes to everything, and tells which canvas it was given
fs.writeFileSync(path.join(dir, 'vision_wasm_module_internal.js'), `export default async (m) => { await new Promise((ok) => m.instantiateWasm({}, ok)); const own = {}; globalThis.engines.push(own); return new Proxy(own, { get: (o, k) => (k === 'then' ? undefined : k in o ? o[k] : /^HEAP/.test(String(k)) ? new Uint8Array(1 << 16) : () => 0) }); };`);
const inside = `
const { parentPort: P, workerData: D } = await import('node:worker_threads'); globalThis.engines = []; globalThis.onmessage = null; globalThis.self = globalThis; globalThis.__MP__ = '';
Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { userAgent: D.ua, platform: 'iPhone' } }); globalThis.importScripts = () => { throw new TypeError('a module'); };
const gl = new Proxy({}, { get: (_, k) => (k === 'getExtension' ? () => null : k === 'canvas' ? null : /^[A-Z_0-9]+$/.test(String(k)) ? 1 : () => ({})) }), flat = new Proxy({}, { get: () => () => ({}), set: () => true });
globalThis.OffscreenCanvas = class { constructor(w, h) { this.width = w; this.height = h; } getContext(k) { return k === '2d' ? flat : D.gl === 'none' || D.gl === 'busy' ? null : gl; } }; globalThis.WebGL2RenderingContext = class {}; if (D.gl === 'none') delete globalThis.WebGL2RenderingContext; if (D.lack) delete globalThis[D.lack];
globalThis.fetch = async (u) => { if (D.offline) throw new TypeError('Load failed'); return new Response(/wasm$/.test(String(u)) ? new Uint8Array(D.broken ? [1, 2, 3] : [0, 97, 115, 109, 1, 0, 0, 0]) : new Uint8Array(64), { headers: { 'content-type': /wasm$/.test(String(u)) ? 'application/wasm' : 'application/octet-stream' } }); };
let sent = false; const said = []; globalThis.postMessage = (m) => { said.push(m); if ((m.error || m.ready) && !sent) { sent = true; setTimeout(() => P.postMessage({ said, canvases: engines.map((e) => e.canvas instanceof OffscreenCanvas), own: new Set(engines.map((e) => e.canvas)).size }), 60); } };
await import(D.file); onmessage({ data: { init: D.origin, first: D.first, cpu: D.cpu } });`;
const run = (o) => new Promise((ok, no) => { const w = new Thread(new URL(`data:text/javascript,${encodeURIComponent(inside)}`), { workerData: { ua: NAMES.chrome, first: ['pose', 'hand'], cpu: false, origin: `${pathToFileURL(dir).href}`, file: pathToFileURL(root).href, ...o } }), to = setTimeout(() => { w.terminate(); no(new Error('no answer')); }, 20000); w.on('message', (m) => { clearTimeout(to); w.terminate(); ok(m); }); w.on('error', (e) => { clearTimeout(to); no(e); }); });
const bad = (m) => m.said.find((x) => x.error), ready = (m) => m.said.some((x) => x.ready), making = (m) => m.said.filter((x) => x.making).map((x) => x.making);
for (const cpu of [false, true]) test(`every tracker is set up ${cpu ? 'on the processor' : 'on the graphics chip'}, whatever the browser calls itself`, async () => {
  for (const [name, ua] of Object.entries(NAMES)) for (const first of [['pose', 'hand'], ['hand', 'face']]) {
    const m = await run({ ua, first, cpu }), who = `${name}, ${first}`; assert.equal(bad(m)?.error, undefined, who); assert.ok(ready(m), who); assert.deepEqual(making(m).sort(), ['face', 'hand', 'pose'], `${who}: one try for each, none failed`);
    assert.deepEqual(m.canvases, [true, true, true], who); assert.equal(m.own, 3, `${who}: a canvas for each`);
  }
});
test('what a device can never do is told at once, and what may heal is told apart', async () => {
  for (const [o, why, lost] of [[{ lack: 'OffscreenCanvas' }, 'canvas', false], [{ gl: 'none' }, 'webgl', false], [{ gl: 'busy' }, 'webgl?', false], [{ lack: 'WebAssembly' }, 'wasm', false], [{ broken: true }, 'setup', false], [{ offline: true }, 'setup', true]]) {
    const m = await run(o), e = bad(m); assert.ok(e, JSON.stringify(o)); assert.equal(e.lost, lost, JSON.stringify(o)); assert.equal(e.why, why); assert.ok(!ready(m)); }
});

// ---------- the page's half: when to go on trying, and when to stop ----------
let now = 1e6; Object.defineProperty(globalThis, 'performance', { configurable: true, value: { now: () => now } }); const { Tracker } = await import('../src/tracking.js');
/** A tracker with a camera that runs, and workers that answer what we say. `made` counts them. */
function rig(t, answer) {
  t.mock.timers.enable({ apis: ['setTimeout', 'setInterval'] }); const made = [], stopped = [], warn = console.warn; console.warn = () => {}; const old = Object.getOwnPropertyDescriptor(globalThis, 'navigator');
  globalThis.OffscreenCanvas = class {}; globalThis.createImageBitmap = async () => ({ close() {} }); globalThis.location = { origin: '' };
  globalThis.Worker = class { constructor(u, o) { if (!answer.old) void o.type; if (String(u).startsWith('http://:')) throw new SyntaxError('address'); made.push(this); } postMessage(m) { if (m.init !== undefined) Promise.resolve().then(() => (answer.old ? this.onerror({ message: 'Unexpected token' }) : this.onmessage({ data: typeof answer === 'function' ? answer(made.length) : answer }))); } terminate() {} };
  const track = { stop() { stopped.push(1); }, readyState: 'live' }, stream = { getTracks: () => [track], getVideoTracks: () => [track] }; Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { mediaDevices: { getUserMedia: async () => stream } } });
  globalThis.document = { hidden: false, createElement: () => ({ play: async () => {}, readyState: 0, videoWidth: 480, videoHeight: 640 }) };
  t.after(() => { T.stop(); console.warn = warn; for (const k of ['Worker', 'OffscreenCanvas', 'createImageBitmap', 'document', 'location']) delete globalThis[k]; if (old) Object.defineProperty(globalThis, 'navigator', old); });
  const T = new Tracker(), rest = async () => { for (let i = 0; i < 30; i++) await null; }; return { T, made, stopped, rest, go: async (ms) => { for (let i = 0; i < ms; i += 100) { now += 100; T.picAt = T.newAt = now; t.mock.timers.tick(100); await rest(); } } };
}
test('a device that can never do it: one try, then peace, camera off, and only a button tries again', async (t) => {
  const { T, made, stopped, go } = rig(t, { error: 'This device has no webgl', why: 'webgl', lost: false }), told = []; T.onHealth = (h) => told.push(h.state); await T.start().catch(() => {}); await go(60000);
  assert.equal(T.health.state, 'unable'); assert.equal(T.health.why, 'webgl'); assert.equal(made.length, 1); assert.equal(T.state, 'off'); assert.equal(stopped.length, 1, 'the camera is off'); assert.equal(told.filter((s) => s === 'unable').length, 1, 'said once');
  T.stop(); assert.equal(T.health.state, 'off'); assert.equal(await T.start(), false); T.wake(); await go(20000); assert.equal(T.health.state, 'unable', 'the next match knows it at once'); assert.equal(made.length, 1); assert.equal(await T.prepare(), false); assert.equal(made.length, 1);
  await T.ask().catch(() => {}); await go(100); assert.equal(made.length, 2);
});
test('a set-up that fails three times, a busy graphics chip that fails twice, a browser without module workers', async (t) => {
  await t.test('set-up', async (t) => { const { T, made, go } = rig(t, { error: 'x', why: 'setup', lost: false }); await T.start().catch(() => {}); await go(60000); assert.equal(T.health.state, 'unable'); assert.equal(T.health.why, 'setup'); assert.equal(made.length, 3); });
  await t.test('chip', async (t) => { const { T, made, go } = rig(t, { error: 'x', why: 'webgl?', lost: false }); await T.start().catch(() => {}); await go(60000); assert.equal(T.health.state, 'unable'); assert.equal(T.health.why, 'webgl'); assert.equal(made.length, 2); });
  await t.test('workers', async (t) => { const { T, made, go } = rig(t, { old: true }); await T.start().catch(() => {}); await go(60000); assert.equal(T.health.state, 'unable'); assert.equal(T.health.why, 'worker'); assert.equal(made.length, 1); });
});
test('a download that breaks off heals by itself and is never called final', async (t) => {
  const { T, made, go } = rig(t, (n) => (n < 5 ? { error: 'Load failed', why: 'setup', lost: true } : { ready: true })); await T.start().catch(() => {}); await go(4500); assert.equal(T.health.state, 'models'); assert.equal(T.never, ''); await go(20000); assert.equal(T.state, 'on'); assert.equal(made.length, 5);
});
test('a tracker that breaks down again and again is given up, one that then runs well is not', async (t) => {
  const { T, made, go } = rig(t, { ready: true }); await T.start(); assert.equal(T.state, 'on'); for (let i = 0; i < 4; i++) { T.heal('errors'); await go(200); } T.ansAt = now + 1e6; await go(21000); T.ansAt = now; for (let i = 0; i < 4; i++) { T.heal('errors'); await go(200); } assert.equal(T.state, 'on'); T.heal('errors'); await go(30000); assert.equal(T.health.state, 'unable'); assert.equal(T.health.why, 'breaks'); assert.equal(made.length, 9); T.stop(); await T.start(); assert.equal(T.state, 'on', 'a new match may try again');
});
test('a slow line gets all the time it needs, as long as something arrives', async (t) => {
  const { T, made, go } = rig(t, { moving: true }); T.start().catch(() => {}); await go(40000); for (let i = 0; i < 6; i++) { made[0].onmessage({ data: { moving: true } }); await go(40000); } assert.equal(made.length, 1); made[0].onmessage({ data: { ready: true } }); await go(100); assert.equal(T.state, 'on');
});
test('a camera that never gives a picture is not asked for ever', async (t) => {
  const { T, go } = rig(t, { ready: true }); let asked = 0; const get = navigator.mediaDevices.getUserMedia; navigator.mediaDevices.getUserMedia = () => { asked++; return get(); }; document.createElement = () => ({ play: async () => { throw Object.assign(new Error('x'), { name: 'NotAllowedError' }); } });
  await T.start().catch(() => {}); assert.equal(T.health.state, 'stuck', 'a video that does not play is not a player who said no'); await go(120000); assert.equal(asked, 7); T.wake(); await go(300); assert.equal(asked, 8, 'back on the page: a fresh start');
});
test('only a camera we have not met yet starts the asking again: some browsers report a change whenever a camera is opened', async () => {
  const { Tracker } = await import('../src/tracking.js'), was = Object.getOwnPropertyDescriptor(globalThis, 'navigator'); let l = []; Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { mediaDevices: { enumerateDevices: async () => l.map((deviceId) => ({ kind: 'videoinput', deviceId })) } } });
  try { const T = new Tracker(), see = (...ids) => { l = ids; return T.plugged(); }; assert.equal(await see(''), true); for (const ids of [[], [''], []]) assert.equal(await see(...ids), false); assert.equal(await see('a', 'b'), true, 'the names come with the first yes'); for (const ids of [[''], ['b', 'a'], ['a']]) assert.equal(await see(...ids), false); assert.equal(await see('c'), true); } finally { Object.defineProperty(globalThis, 'navigator', was); }
});
