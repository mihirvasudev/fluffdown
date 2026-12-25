import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FLAWS, STICK, ENDS, deal, still, clear, stick, under, through, newEcho, flawOf } from '../src/fightgags.js';
import { FLIGHT, STUCK, SPRAWL } from '../shared/bout.js';
import { ORDER, FIGHT } from '../shared/rivals.js';

/** A stage without a picture: it only counts what happens on it. */
function stage(calm = false, i = 1) {
  const heard = [], seen = { look: 0, wear: 0, thud: 0 }, any = new Proxy(() => any, { get: (o, k) => (k === Symbol.toPrimitive ? () => 0 : any), set: () => true }), xyz = () => ({ x: 0, y: 0, z: 0, set(x, y, z) { Object.assign(this, { x, y, z }); }, setScalar(s) { this.x = this.y = this.z = s; } }), thing = () => ({ visible: false, position: xyz(), rotation: xyz(), scale: xyz() });
  const f = { i, face: i ? 1 : -1, x: 0, z: i ? -1.6 : 1.6, at: xyz(), chest: xyz(), side0: 0, echo: newEcho(), holds: 0, poked: -9, rig: {}, av: { effect: (k) => k === 'bighead' && seen.look++ }, wear: () => seen.wear++ }; f.foe = { x: 0, z: -f.z, at: xyz() };
  const G = { W: { calm, shake: 0, hype: 0, burst() {}, cam: { fov: 50, aspect: 0.46 } }, R: { crack: { value: 0 }, want: 0, brace() {} }, fx: { big: [0, 1, 2, 3, 4, 5].map(thing), behind: (v) => v, ring() {} }, st: [{ i: 0 }, { i: 1 }], app: { audio: { toy: (k) => heard.push(k), fx: (k) => heard.push(k), flinch() {} } }, cam: { az: 0.5 }, thud: () => seen.thud++, puff() {}, pan() {}, slowmo() {}, smash() {}, onGlass() {}, trail() {}, twinkle() {}, poke() {}, hole() {} };
  return { f, G, heard, seen };
}
const BODY = ['pitch', 'roll', 'spin', 'x', 'y', 'z', 'w', 'h', 'd', 'foot', 'toes', 'nap', 'eye', 'glass'], turn = (a) => Math.abs(Math.atan2(Math.sin(a), Math.cos(a)));
/** Plays a gag from beginning to end at sixty pictures a second, and looks at every one of them. */
function play(gag, d, { calm = false, i = 1, act = {} } = {}) {
  const s = stage(calm, i), q = still(); s.f.act = { did: 0, y0: 0, ...act }; const all = []; for (let t = 0; t <= d + 1e-9; t += 1 / 60) { clear(q); gag(q, Math.min(t, d), d, s.f, s.G); for (const k of BODY) assert.ok(Number.isFinite(q[k]), `${k} at ${t.toFixed(2)}`); assert.ok(q.p.every(Number.isFinite), `pose at ${t.toFixed(2)}`); assert.ok(q.w > 0.05 && q.h > 0.05 && q.d > 0.05); all.push({ t, ...Object.fromEntries(BODY.map((k) => [k, q[k]])), face: q.face, gone: !!s.f.gone }); } return { ...s, all, end: all.at(-1) };
}
const WHO = ['', ...ORDER];

test('every rival has his own way of leaving himself open, and it fits every length the referee may give', () => {
  for (const id of WHO) for (const calm of [false, true]) { const F = flawOf(id); assert.equal(F, FLAWS[id]); for (const v of FIGHT) { play(F.lure, v.lure / 1000, { calm }); play(F.enjoy, v.enjoy[1] / 1000, { calm }); } play(F.own, 1.7, { calm }); }
  assert.equal(new Set(WHO.map((k) => FLAWS[k].lure)).size, WHO.length); assert.equal(flawOf('nobody'), FLAWS['']);
  for (const id of WHO) { const naps = play(FLAWS[id].lure, 2.7).all.some((x) => x.nap > 0.9); assert.equal(naps, id === 'dozy', id); } const w = play(FLAWS.dozy.trip, 1.9); assert.ok(w.all.every((x) => !(x.nap && x.eye)), 'his bubble has burst before he looks at you'); assert.ok(w.heard.includes('plip'));
});

test('his own accident: he falls down, looks at you with a big head for half a second, and stands there as if nothing had been', () => {
  for (const id of WHO) for (const calm of [false, true]) { const r = play(FLAWS[id].trip, SPRAWL / 1000, { calm }), look = r.all.filter((x) => x.eye === 1 && x.face === 'wow').length / 60; assert.ok(r.seen.thud >= 1, id); assert.ok(look >= 0.4 && look <= 0.6, `${id} looks for ${look.toFixed(2)}`); assert.ok(turn(r.end.pitch) < 0.05 && turn(r.end.roll) < 0.05 && Math.abs(r.end.y) < 0.05, `${id} is on his feet again`); assert.ok(r.end.face === 'sleep', id); }
});

test('whoever is thrown sticks to the stone for a whole second, flat, and is home when the referee lets him fight again', () => {
  for (const ms of [FLIGHT, STUCK]) { const [A, B, C] = STICK(ms / 1000); assert.ok(A < B && B < C && C < ms / 1000); assert.ok(C - A >= 1 && C - A <= 1.55, `${ms}: ${(C - A).toFixed(2)}`); } const [A, B] = STICK(FLIGHT / 1000); assert.ok(B - A >= 1 && B - A <= 1.3);
  for (const way of [0, 1, 2]) for (const calm of [false, true]) { const d = FLIGHT / 1000, r = play(stick, d, { calm, act: { far: 6, x: 0.5, way, lean: 0.1, cat: { s: 1, x: 0, z: 9, g: { position: {}, rotation: {} } } } }), flat = r.all.filter((x) => x.t > A + 0.02 && x.t < B); assert.ok(flat.every((x) => x.d < 0.2 && Math.abs(x.pitch) < 0.01)); assert.ok(Math.abs(r.end.x) < 0.01 && Math.abs(r.end.z) < 0.01 && Math.abs(r.end.y) < 0.02 && turn(r.end.pitch) < 0.01, `way ${way}`); }
});

test('what goes up comes down on either of you: only the shoes stick out, towards the picture, and he keeps a bit of it on his head', () => {
  for (const i of [0, 1]) for (const solo of [false, true]) { const s = stage(false, i), q = still(); s.G.shot = solo ? { k: 'solo' } : null; s.f.act = { did: 0, from: 8 }; clear(q); under(1)(q, 0.8, 1.9, s.f, s.G); const feet = Math.sign(-q.pitch * s.f.face); assert.equal(q.toes, 1); assert.equal(s.seen.wear, 1); assert.equal(feet, i || !solo ? 1 : -1, 'the feet point to where the camera is'); }
});

test('a round ends in one of three ways, each in time, and losing ends with him under the floor', () => {
  for (const E of ENDS) for (const calm of [false, true]) { const r = play(E.f, E.d, { calm }); assert.ok(r.end.gone || turn(r.end.pitch) > 1.4, 'he is away or flat on his back'); assert.ok(E.win <= E.d * 1000 && E.word < E.win); if (E.me) play(E.me, E.d, { calm, i: 0 }); }
  const r = play(through, 3, { calm: false }); assert.ok(r.all.some((x) => x.gone)); assert.ok(r.end.y < -1 && !r.end.gone && r.end.eye === 1, 'and he has one more look at you');
});

test('the endings are dealt like cards: the best one first, none twice before all have been seen, and whoever has beaten himself is not thrown by anybody', () => {
  const was = Object.getOwnPropertyDescriptor(globalThis, 'localStorage'), put = (v) => Object.defineProperty(globalThis, 'localStorage', { value: v, configurable: true, writable: true });
  try {
    for (let k = 0; k < 40; k++) { put({}); const l = Array.from({ length: 9 }, () => deal()); assert.equal(l[0], 0); for (const i of [0, 3, 6]) assert.equal(new Set(l.slice(i, i + 3)).size, ENDS.length, String(l)); }
    for (let k = 0; k < 40; k++) { put({}); const l = [deal(true), deal(true), deal(true)]; assert.ok(l[0] && l[1] && !l[2], String(l)); }
    for (const bad of ['', '[7]', '{}', 'null', '["a"]']) { put({ fd_ko: bad }); assert.equal(deal(), 0, bad); } put(undefined); assert.ok(ENDS[deal()], 'and without a memory it works too');
  } finally { if (was) Object.defineProperty(globalThis, 'localStorage', was); else delete globalThis.localStorage; }
});
